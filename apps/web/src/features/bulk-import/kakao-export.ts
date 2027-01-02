import { strFromU8 } from 'fflate';

import {
  EXPORT_MAX_BYTES,
  extractUrls,
  type FoundLinks,
  toFoundLinks,
} from '@/features/bulk-import/utils';
import { isZip, readZipFiles } from '@/features/bulk-import/zip';

/** 카톡 대화에서 찾은 링크. 대화 내용은 담지 않는다 */
export interface KakaoLink {
  url: string;
  /** 보낸 사람 이름 — 기기 안에서 '내가 보낸 링크' 필터에만 쓰고 서버로 보내지 않는다 */
  sender: string;
  /** 보낸 시각 `YYYY-MM-DDTHH:mm:ss+09:00` — 기간 필터와 정렬에만 쓴다 */
  sentAt: string;
}

/** `unreadable` 은 카톡 내보내기 파일로 읽을 수 없는 것, `tooLarge` 는 대화가 50MB 를 넘는 것 */
export type KakaoExportResult =
  FoundLinks<KakaoLink> | { kind: 'unreadable' } | { kind: 'tooLarge' };

type Message = Omit<KakaoLink, 'url'> & { text: string };

const MAC_HEADER = 'Date,User,Message';

// 따옴표 안에서는 줄이 바뀔 수 있고 `""` 는 따옴표 하나다
const CSV_CELL = String.raw`"[^"]*(?:""[^"]*)*"`;
const MAC_ROW = new RegExp(
  String.raw`^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}),(${CSV_CELL}|[^,\n]*),(${CSV_CELL}|[^\n]*)$`,
  'gm',
);

// 기기를 24시간 표기로 쓰면 오전 · 오후 없이 `13:05` 로 나온다(iPhone 실제 파일로 확인). 그때 오전 · 오후 자리는 빈 문자열이다
const IPHONE_LINE =
  /^(\d{4})\. (\d{1,2})\. (\d{1,2})\. (오전 |오후 |)(\d{1,2}):(\d{2}), (.+?) : (.*)$/;
const ANDROID_LINE =
  /^(\d{4})년 (\d{1,2})월 (\d{1,2})일 (오전 |오후 |)(\d{1,2}):(\d{2}), (.+?) : (.*)$/;
const WINDOWS_LINE = /^\[(.+?)\] \[(오전 |오후 |)(\d{1,2}):(\d{2})\] (.*)$/;
const WINDOWS_DATE_LINE =
  /^-{15} (\d{4})년 (\d{1,2})월 (\d{1,2})일 [월화수목금토일]요일 -{15}$/;

const pad = (value: string | number) => String(value).padStart(2, '0');

function toDate(year: string, month: string, day: string) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function toSentAt(
  date: string,
  meridiem: string,
  hour: string,
  minute: string,
) {
  // 오전 12시는 0시, 오후 12시는 12시다
  const hour24 =
    meridiem === ''
      ? Number(hour)
      : (Number(hour) % 12) + (meridiem === '오후 ' ? 12 : 0);
  return `${date}T${pad(hour24)}:${minute}:00+09:00`;
}

function unquote(cell: string) {
  return cell.startsWith('"') ? cell.slice(1, -1).replaceAll('""', '"') : cell;
}

function readMacMessages(text: string): Message[] {
  return Array.from(
    text.matchAll(MAC_ROW),
    ([, date, time, sender, message]) => ({
      sender: unquote(sender),
      sentAt: `${date}T${time}+09:00`,
      text: unquote(message),
    }),
  );
}

/** iPhone · Android — 메시지 줄마다 날짜와 시각이 있다 */
function readDatedLine(pattern: RegExp) {
  return (line: string): Message | null => {
    const match = pattern.exec(line);
    if (match === null) return null;
    const [, year, month, day, meridiem, hour, minute, sender, text] = match;
    return {
      sender,
      sentAt: toSentAt(toDate(year, month, day), meridiem, hour, minute),
      text,
    };
  };
}

/** Windows — 메시지 줄에는 시각만 있어, 위에 나온 날짜 구분선의 날짜를 기억해 합친다 */
function readWindowsLine() {
  let date: string | null = null;
  return (line: string): Message | null => {
    const dateMatch = WINDOWS_DATE_LINE.exec(line);
    if (dateMatch !== null) {
      const [, year, month, day] = dateMatch;
      date = toDate(year, month, day);
      return null;
    }
    const match = WINDOWS_LINE.exec(line);
    if (match === null || date === null) return null;
    const [, sender, meridiem, hour, minute, text] = match;
    return { sender, sentAt: toSentAt(date, meridiem, hour, minute), text };
  };
}

/**
 * 메시지 줄이 아닌 줄은 바로 앞 메시지에 붙인다. 첫 메시지보다 위에 있는 머리글은 버린다.
 * 날짜 구분선도 앞 메시지에 붙지만 링크가 없어 결과가 달라지지 않는다
 */
function groupLines(
  lines: readonly string[],
  readLine: (line: string) => Message | null,
): Message[] {
  const messages: Message[] = [];
  for (const line of lines) {
    const message = readLine(line);
    const last = messages.at(-1);
    if (message !== null) messages.push(message);
    else if (last !== undefined) last.text += `\n${line}`;
  }
  return messages;
}

/** 올린 기기가 아니라 내용으로 형식을 정한다 — 메시지로 읽히는 줄이 가장 많은 형식. 하나도 없으면 빈 배열 */
function readTextMessages(text: string): Message[] {
  const lines = text.split('\n');
  return [
    readDatedLine(IPHONE_LINE),
    readDatedLine(ANDROID_LINE),
    readWindowsLine(),
  ]
    .map((readLine) => groupLines(lines, readLine))
    .reduce((best, messages) =>
      messages.length > best.length ? messages : best,
    );
}

/** 카톡 대화가 아니면 null */
function readLinks(raw: string): KakaoLink[] | null {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const isMac = text.split('\n', 1)[0] === MAC_HEADER;
  const messages = isMac ? readMacMessages(text) : readTextMessages(text);
  if (messages.length === 0 && !isMac) return null;

  return messages.flatMap(({ sender, sentAt, text: body }) =>
    extractUrls(body).map((url) => ({ url, sender, sentAt })),
  );
}

/** 파일의 대화 글. zip 이면 안의 `.txt` 만 읽는다. 상한을 넘으면 `tooLarge` */
async function readTexts(file: Blob): Promise<string[] | 'tooLarge'> {
  if (await isZip(file)) {
    const result = await readZipFiles(file, {
      isWanted: (name) => name.toLowerCase().endsWith('.txt'),
      maxBytes: EXPORT_MAX_BYTES,
    });
    return result.kind === 'tooLarge'
      ? 'tooLarge'
      : result.files.map((bytes) => strFromU8(bytes));
  }
  if (file.size > EXPORT_MAX_BYTES) return 'tooLarge';
  return [strFromU8(new Uint8Array(await file.arrayBuffer()))];
}

/**
 * 카톡 내보내기 파일에서 링크 · 보낸 사람 · 보낸 시각을 뽑는다 (IMPORT-08).
 * Mac `.csv`, iPhone `.zip`(안의 `.txt`), Android · Windows `.txt` 를 받는다.
 * 링크는 파일에 나온 순서이고, 같은 링크도 합치지 않는다 — 합치는 것은 필터를 건 뒤다(`filterKakaoLinks` → `uniqueByUrl`)
 */
export async function parseKakaoExport(file: Blob): Promise<KakaoExportResult> {
  // 깨진 zip 과 읽는 중에 사라진 파일은 던진다
  const texts = await readTexts(file).catch(() => []);
  if (texts === 'tooLarge') return { kind: 'tooLarge' };
  const chats = texts.map(readLinks).filter((links) => links !== null);
  return chats.length === 0
    ? { kind: 'unreadable' }
    : toFoundLinks(chats.flat());
}
