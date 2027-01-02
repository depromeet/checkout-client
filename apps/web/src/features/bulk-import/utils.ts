import { readAppVersion } from '@checkout/shared';

import type { CheckLinksResult } from '@/features/bulk-import/api/check-links.schema';
import type {
  BookmarkFolder,
  BookmarkLink,
} from '@/features/bulk-import/bookmark-export';
import type {
  ExportFileFailure,
  ExportFileResult,
  ExportSource,
  FoundExportLinks,
} from '@/features/bulk-import/export-file';
import type { KakaoTalkGuideKind } from '@/features/bulk-import/guides';
import type { KakaoLink } from '@/features/bulk-import/kakao-export';
import { startOfKoreaDayMonthsAgo } from '@/lib/korea-date';
import { toSafeExternalUrl, URL_MAX_LENGTH } from '@/lib/safe-url';

// ── 내보내기 파일 ──────────────────────────────────────

/** 읽을 수 있는 파일 크기 50MB (IMPORT-08) — zip 은 전체가 아니라 안에서 읽을 파일(카톡은 대화, 노션은 글)을 푼 크기로 잰다 */
export const EXPORT_MAX_BYTES = 50 * 1024 * 1024;

/** 파일을 읽은 결과. `noLinks` 는 읽었지만 링크가 하나도 없는 것 */
export type FoundLinks<T> =
  | {
      kind: 'links';
      /** 파일에 나온 순서. 찾은 링크가 모두 너무 길면 빈 배열이다 */
      links: T[];
      /** 2,048자를 넘어 뺀 개수 — "주소가 너무 긴 링크 N개는 제외했어요" */
      tooLongCount: number;
    }
  | { kind: 'noLinks' };

/** 서버가 받지 않는 2,048자 넘는 링크를 빼고 몇 개인지 센다 */
export function toFoundLinks<T extends { url: string }>(
  found: readonly T[],
): FoundLinks<T> {
  if (found.length === 0) return { kind: 'noLinks' };
  const links = found.filter(({ url }) => url.length <= URL_MAX_LENGTH);
  return { kind: 'links', links, tooLongCount: found.length - links.length };
}

/** 링크의 제목. 비었거나 제목 자리에 주소가 적혀 있으면 제목 없음(null)이다 */
export function toLinkTitle(text: string): string | null {
  const title = text.trim();
  return title === '' || /^https?:\/\//i.test(title) ? null : title;
}

// ── 글에서 링크 뽑기 ───────────────────────────────────

// 서버 `SaveInput` 처럼 `http(s)://` 로 시작하는 것만 링크로 본다(대소문자 무관).
// 서버는 공백에서만 끊지만, 대화에는 링크에 글이 붙어 있어 꺾쇠 · 낫표 · 따옴표 · 이모지에서도 끊는다.
// 쉼표 바로 뒤에 `http(s)://` 가 오면 거기서 끊어 다음 링크로 본다. 그 밖의 쉼표는 주소의 일부다
const URL_CANDIDATE =
  /https?:\/\/(?:(?!,https?:\/\/)[^\s<>"'“”‘’「」『』【】《》〈〉\p{Extended_Pictographic}\p{Regional_Indicator}])+/giu;

// 도메인에 붙은 한글(`https://a.com입니다`). 한글 도메인(`https://한글.kr`)은 앞이 영문 · 숫자가 아니라 남는다
const HANGUL_AFTER_HOST = /^(https?:\/\/[^/?#]*?[a-z0-9])[가-힣].*$/i;
const TRAILING_PUNCTUATION = /[.,!?;:~^*…·。、，！？]+$/;
const TRAILING_JAMO = /[ㄱ-ㅎㅏ-ㅣ]+$/;
// 영문 · 숫자 바로 뒤에 붙어 끝난 한글(`/abc입니다`). `/` · `=` · `-` 뒤의 한글(`/w/카카오톡`)은 주소다
const TRAILING_HANGUL = /([a-z0-9])[가-힣]+$/i;

const OPENER_BY_CLOSER = new Map([
  [')', '('],
  [']', '['],
]);

/** 짝이 없는 닫는 괄호부터 뒤를 자른다 — `(https://a.com/x)를` 의 `)를`. 주소 안에서 짝이 맞는 괄호는 남긴다 */
function cutAtUnmatchedCloser(url: string) {
  const open: string[] = [];
  for (const [index, char] of Array.from(url).entries()) {
    if (char === '(' || char === '[') open.push(char);
    const opener = OPENER_BY_CLOSER.get(char);
    if (opener !== undefined && open.pop() !== opener) {
      return Array.from(url).slice(0, index).join('');
    }
  }
  return url;
}

function trimAttachedText(candidate: string) {
  let url = cutAtUnmatchedCloser(candidate).replace(HANGUL_AFTER_HOST, '$1');
  let previous: string;
  // 문장부호 · 자음 · 한글이 섞여 붙을 수 있어(`입니다ㅋㅋ!`) 더 뗄 것이 없을 때까지 뗀다
  do {
    previous = url;
    url = url
      .replace(TRAILING_PUNCTUATION, '')
      .replace(TRAILING_JAMO, '')
      .replace(TRAILING_HANGUL, '$1');
  } while (url !== previous);
  return url;
}

/** 글에 있는 링크를 나온 순서대로 모두 뽑는다. 링크 앞뒤에 붙은 문장부호와 한글은 뗀다. 너무 긴 링크도 준다 — 빼고 세는 것은 `toFoundLinks` */
export function extractUrls(text: string): string[] {
  return Array.from(text.matchAll(URL_CANDIDATE), ([candidate]) =>
    trimAttachedText(candidate),
  ).filter((url) => toSafeExternalUrl(url) !== null);
}

// ── 사이트 ─────────────────────────────────────────────

/** 사이트 필터 (IMPORT-08) */
export type ImportSite =
  'youtube' | 'blog' | 'instagram' | 'notion' | 'shopping' | 'etc';

/** 화면에 보이는 순서와 이름 (시안 4865:30229) */
export const IMPORT_SITES: readonly { site: ImportSite; label: string }[] = [
  { site: 'youtube', label: '유튜브' },
  { site: 'blog', label: '블로그' },
  { site: 'instagram', label: '인스타그램' },
  { site: 'notion', label: '노션' },
  { site: 'shopping', label: '쇼핑' },
  { site: 'etc', label: '기타' },
];

// 서버 `LinkSites.kt` 의 도메인 표와 맞춘다. 쇼핑은 그 표의 '쇼핑 · 선물' 묶음이다
const SITE_BY_DOMAIN = new Map<string, ImportSite>([
  ['youtube.com', 'youtube'],
  ['youtube-nocookie.com', 'youtube'],
  ['youtu.be', 'youtube'],
  ['blog.naver.com', 'blog'],
  ['tistory.com', 'blog'],
  ['velog.io', 'blog'],
  ['brunch.co.kr', 'blog'],
  ['medium.com', 'blog'],
  ['instagram.com', 'instagram'],
  ['notion.site', 'notion'],
  ['notion.so', 'notion'],
  ['app.notion.com', 'notion'],
  ['gift.kakao.com', 'shopping'],
  ['coupang.com', 'shopping'],
  ['smartstore.naver.com', 'shopping'],
  ['musinsa.com', 'shopping'],
  ['29cm.co.kr', 'shopping'],
  ['ohou.se', 'shopping'],
]);

/** 링크에 접속하지 않고 도메인만 보고 나눈다. 하위 도메인(`m.blog.naver.com`)도 같은 사이트다 */
export function siteOf(url: string): ImportSite {
  const safeUrl = toSafeExternalUrl(url);
  if (safeUrl === null) return 'etc';
  const labels = new URL(safeUrl).hostname.replace(/\.$/, '').split('.');
  for (let start = 0; start < labels.length; start += 1) {
    const site = SITE_BY_DOMAIN.get(labels.slice(start).join('.'));
    if (site !== undefined) return site;
  }
  return 'etc';
}

/** 사이트별 링크 개수. 링크가 없는 사이트는 0 이다 */
export function countBySite(
  links: readonly { url: string }[],
): Record<ImportSite, number> {
  const counts: Record<ImportSite, number> = {
    youtube: 0,
    blog: 0,
    instagram: 0,
    notion: 0,
    shopping: 0,
    etc: 0,
  };
  for (const { url } of links) counts[siteOf(url)] += 1;
  return counts;
}

/** 고른 사이트의 링크만 남긴다. 하나도 고르지 않았으면 빈 배열 */
export function filterBySites<T extends { url: string }>(
  links: readonly T[],
  sites: ReadonlySet<ImportSite>,
): T[] {
  return links.filter(({ url }) => sites.has(siteOf(url)));
}

// ── 중복 · 개수 ────────────────────────────────────────

/** 주소가 완전히 같은 링크는 앞에 있는 것만 남긴다. 주소가 달라도 같은 링크인지는 서버가 판단한다 */
export function uniqueByUrl<T extends { url: string }>(
  links: readonly T[],
): T[] {
  const seen = new Set<string>();
  return links.filter(({ url }) => {
    if (seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}

/** 링크 하나의 확인 결과(I-6) */
export interface LinkCheck extends Omit<
  CheckLinksResult['results'][number],
  'index'
> {
  url: string;
}

interface CheckedUrl {
  /** 같은 링크(`linkKey`) 가운데 처음 나온 주소 — 주소 모양만 다른 링크를 하나로 본다 */
  url: string;
  alreadySaved: boolean;
}

/** 찾은 주소마다의 확인 결과. 링크로 볼 수 없는 주소(`INVALID`)는 없다 */
export type CheckedUrls = ReadonlyMap<string, CheckedUrl>;

/** 주소를 한 번에 보낼 수 있는 만큼(`size`)씩 차례로 확인해 주소마다의 결과로 잇는다. `index` 는 보낸 묶음 안의 순서다 */
export async function checkInBatches(
  urls: readonly string[],
  size: number,
  check: (batch: readonly string[]) => Promise<CheckLinksResult>,
): Promise<LinkCheck[]> {
  const checks: LinkCheck[] = [];
  for (let start = 0; start < urls.length; start += size) {
    const batch = urls.slice(start, start + size);
    const { results } = await check(batch);
    for (const { index, status, linkKey } of results)
      checks.push({ url: batch[index], status, linkKey });
  }
  return checks;
}

export function indexLinkChecks(checks: readonly LinkCheck[]): CheckedUrls {
  const firstUrlByKey = new Map<string, string>();
  const checked = new Map<string, CheckedUrl>();
  for (const { url, status, linkKey } of checks) {
    if (linkKey === null) continue;
    const firstUrl = firstUrlByKey.get(linkKey) ?? url;
    firstUrlByKey.set(linkKey, firstUrl);
    checked.set(url, {
      url: firstUrl,
      alreadySaved: status === 'ALREADY_SAVED',
    });
  }
  return checked;
}

/** 담을 수 있는 링크 — 이미 담았거나 링크로 볼 수 없는 것을 빼고, 같은 링크는 주소를 하나로 맞춘다. 합치지는 않는다 */
export function savableLinks<T extends { url: string }>(
  links: readonly T[],
  checkedUrls: CheckedUrls,
): T[] {
  return links.flatMap((link) => {
    const checked = checkedUrls.get(link.url);
    return checked === undefined || checked.alreadySaved
      ? []
      : [{ ...link, url: checked.url }];
  });
}

/**
 * 필터를 건 링크에서 담을 것만 남기고, 이미 담았거나 서로 겹쳐 뺀 개수를 센다.
 * 필터를 건 뒤에 부른다 — 먼저 빼면 필터를 바꿨을 때 개수가 맞지 않는다 (PRD IMPORT-08)
 */
export function pickableLinks<T extends { url: string }>(
  links: readonly T[],
  checkedUrls: CheckedUrls,
): { links: T[]; duplicateCount: number } {
  const pickable = uniqueByUrl(savableLinks(links, checkedUrls));
  const validCount = links.filter(({ url }) => checkedUrls.has(url)).length;
  return { links: pickable, duplicateCount: validCount - pickable.length };
}

/** 뺀 링크 안내. 뺀 것이 없으면 null. 둘 다 있을 때의 줄바꿈은 시안 그대로다 (시안 5378:5010) */
export function excludedLinksMessage(
  duplicateCount: number,
  tooLongCount: number,
): string | null {
  if (duplicateCount > 0 && tooLongCount > 0)
    return `중복 링크 ${duplicateCount}개와 주소가 너무 긴 링크 ${tooLongCount}개는\n제외했어요.`;
  if (duplicateCount > 0) return `중복 링크 ${duplicateCount}개는 제외했어요.`;
  if (tooLongCount > 0)
    return `주소가 너무 긴 링크 ${tooLongCount}개는 제외했어요.`;
  return null;
}

/** 고른 개수가 이번 주 남은 개수를 몇 개 넘었나. 넘지 않았으면 0 */
export function overLimitCount(selected: number, remaining: number) {
  return Math.max(selected - remaining, 0);
}

// ── 카톡 필터 ──────────────────────────────────────────

/** 보낸 사람 필터 — 전체 / 내가 보낸 링크만 */
export type SenderFilter = 'all' | 'mine';

/** 기간 필터 — 최근 1개월 / 3개월 / 1년 / 전체 */
export type PeriodFilter = '1month' | '3months' | '1year' | 'all';

const PERIOD_MONTHS: Record<Exclude<PeriodFilter, 'all'>, number> = {
  '1month': 1,
  '3months': 3,
  '1year': 12,
};

/** 앞뒤 공백을 뺀 이름이 완전히 같을 때만 나로 본다 — 비슷한 이름까지 맞추면 다른 사람이 나로 잡힌다 */
function isSentBy(link: KakaoLink, name: string) {
  return link.sender.trim() === name.trim();
}

/** '내가 보낸 링크'를 고를 수 있나 — 로그인한 이름과 같은 이름이 없으면 보낸 사람 필터를 숨긴다 */
export function canFilterBySender(links: readonly KakaoLink[], myName: string) {
  return links.some((link) => isSentBy(link, myName));
}

export interface KakaoLinkFilter {
  sender: SenderFilter;
  /** 로그인한 이름 */
  myName: string;
  period: PeriodFilter;
  /** 지금 시각 — 기간을 여기서부터 한국 날짜로 센다 */
  now: Date;
}

/**
 * 보낸 사람 · 기간으로 거르고, 최근에 보낸 순으로 준다 (IMPORT-08).
 * 같은 링크는 합치지 않는다 — 합치면 "중복 링크 N개는 제외했어요"의 개수를 셀 수 없다. 거른 뒤에 부르는 쪽이 합친다(`uniqueByUrl` — 앞에 있는 최근 것이 남는다).
 * 먼저 합치면 상대도 보낸 링크가 '내가 보낸 링크'에서 빠질 수 있다. 사이트별 개수(`countBySite`)는 합친 결과로 세고, 사이트는 그 뒤에 거른다(`filterBySites`)
 */
export function filterKakaoLinks(
  links: readonly KakaoLink[],
  { sender, myName, period, now }: KakaoLinkFilter,
): KakaoLink[] {
  const since =
    period === 'all'
      ? -Infinity
      : startOfKoreaDayMonthsAgo(now, PERIOD_MONTHS[period]);

  return (
    links
      .filter(
        (link) =>
          (sender === 'all' || isSentBy(link, myName)) &&
          Date.parse(link.sentAt) >= since,
      )
      // 파일은 오래된 것부터라, 뒤집어 두면 시각이 같은 링크도 나중에 보낸 것이 위로 온다(sort 는 같은 값의 순서를 지킨다)
      .reverse()
      .sort((a, b) => Date.parse(b.sentAt) - Date.parse(a.sentAt))
  );
}

// ── 북마크 폴더 ────────────────────────────────────────

/** 링크가 든 폴더부터 맨 위 폴더까지. 폴더에 들지 않은 링크는 `[null]` */
function folderPath(
  folderId: number | null,
  parentById: ReadonlyMap<number, number | null>,
): (number | null)[] {
  if (folderId === null) return [null];
  const path: number[] = [];
  let current: number | null | undefined = folderId;
  while (typeof current === 'number') {
    path.push(current);
    current = parentById.get(current);
  }
  return path;
}

const toParentById = (folders: readonly BookmarkFolder[]) =>
  new Map(folders.map(({ id, parentId }) => [id, parentId]));

/**
 * 폴더별 링크 개수. 상위 폴더에는 하위 폴더의 링크도 넣고, `null` 은 폴더에 들지 않은 링크다.
 * 한 폴더 안에서 주소가 같은 링크는 하나로 센다 — 골랐을 때 담기는 개수와 맞춘다
 */
export function countByFolder(
  links: readonly BookmarkLink[],
  folders: readonly BookmarkFolder[],
): Map<number | null, number> {
  const parentById = toParentById(folders);
  const urlsById = new Map<number | null, Set<string>>([
    [null, new Set()],
    ...folders.map(({ id }) => [id, new Set<string>()] as const),
  ]);
  for (const { url, folderId } of links) {
    for (const id of folderPath(folderId, parentById)) {
      const urls = urlsById.get(id);
      if (urls !== undefined) urls.add(url);
    }
  }
  return new Map(Array.from(urlsById, ([id, urls]) => [id, urls.size]));
}

/**
 * 고른 폴더에 바로 든 링크만 남긴다 (IMPORT-08). 하위 폴더는 `toggleFolder` 가 함께 고른다 —
 * 여기서 하위까지 넣으면 상위를 켠 채 끈 하위 폴더의 링크가 그대로 담긴다. 하나도 고르지 않았으면 빈 배열.
 * 같은 링크는 합치지 않는다 — 합치면 "중복 링크 N개는 제외했어요"의 개수를 셀 수 없다. 거른 뒤에 부르는 쪽이 합친다.
 * 먼저 합치면 두 폴더에 든 링크가 뒤 폴더만 골랐을 때 빠진다
 */
export function filterByFolders(
  links: readonly BookmarkLink[],
  selected: ReadonlySet<number>,
): BookmarkLink[] {
  return links.filter(
    ({ folderId }) => folderId !== null && selected.has(folderId),
  );
}

/** 폴더를 누른 뒤의 선택 — 하위 폴더도 함께 켜고 끈다. 상위 폴더는 그대로 두어 거기 바로 든 링크는 남는다 */
export function toggleFolder(
  folders: readonly BookmarkFolder[],
  selected: ReadonlySet<number>,
  folderId: number,
): Set<number> {
  const parentById = toParentById(folders);
  const next = new Set(selected);
  for (const { id } of folders) {
    if (!folderPath(id, parentById).includes(folderId)) continue;
    if (selected.has(folderId)) next.delete(id);
    else next.add(id);
  }
  return next;
}

// ── 고르기 ─────────────────────────────────────────────

/** 고르기 화면의 필터. 가져온 곳에 없는 필터는 쓰지 않는다 */
export interface LinkFilters extends KakaoLinkFilter {
  folderIds: ReadonlySet<number>;
  sites: ReadonlySet<ImportSite>;
}

/** 사이트를 뺀 필터를 건다 — 사이트별 개수는 이 결과로 센다 */
function filterFound(
  found: FoundExportLinks,
  filters: LinkFilters,
): readonly { url: string }[] {
  if (found.source === 'KAKAO_TALK')
    return filterKakaoLinks(found.links, filters);
  if (found.source === 'NOTION') return found.links;
  const { links, folders } = found;
  // 폴더에 들지 않은 링크는 누를 칩이 없다. 폴더를 모두 골랐을 때(거르지 않을 때)만 넣어, 일부만 고르면 고른 폴더의 링크만 담긴다
  return filters.folderIds.size === folders.length
    ? links
    : filterByFolders(links, filters.folderIds);
}

/** 필터를 건 뒤 담을 링크와 화면에 보일 개수 */
export function pickLinks(
  found: FoundExportLinks,
  checkedUrls: CheckedUrls,
  filters: LinkFilters,
) {
  const { links, duplicateCount } = pickableLinks(
    filterFound(found, filters),
    checkedUrls,
  );
  return {
    /** 담을 링크의 주소. 원본 순서 그대로다 */
    urls: filterBySites(links, filters.sites).map(({ url }) => url),
    duplicateCount,
    siteCounts: countBySite(links),
    /** 보낸 사람 · 기간 · 폴더에 맞는 링크가 있는지 */
    hasMatch: links.length > 0,
  };
}

/** 폴더마다 골랐을 때 담기는 개수 */
export function countSavableByFolder(
  found: Extract<FoundExportLinks, { source: 'BROWSER_BOOKMARK' }>,
  checkedUrls: CheckedUrls,
) {
  return countByFolder(savableLinks(found.links, checkedUrls), found.folders);
}

/** 고른 파일의 지금 단계 */
export type ImportStep =
  | { kind: 'finding' }
  | { kind: 'failed'; failure: ExportFileFailure }
  | { kind: 'allSaved' }
  | { kind: 'picking'; found: FoundExportLinks; checkedUrls: CheckedUrls };

/** 아직 받지 못한 값은 undefined 다 */
export function toImportStep(
  result: ExportFileResult | undefined,
  checkedUrls: CheckedUrls | undefined,
): ImportStep {
  if (result === undefined) return { kind: 'finding' };
  if (result.kind !== 'links') return { kind: 'failed', failure: result.kind };
  // 찾은 링크가 모두 너무 길면 확인할 주소가 없다
  if (result.links.length === 0) return { kind: 'failed', failure: 'noLinks' };
  if (checkedUrls === undefined) return { kind: 'finding' };
  if (savableLinks<{ url: string }>(result.links, checkedUrls).length > 0)
    return { kind: 'picking', found: result, checkedUrls };
  // 이미 담은 것도 없으면 모두 서버가 링크로 보지 않는 주소다
  return checkedUrls.size > 0
    ? { kind: 'allSaved' }
    : { kind: 'failed', failure: 'noLinks' };
}

// ── 파일을 읽지 못함 ───────────────────────────────────

/** 가져올 곳 이름 — 시트의 버튼과 화면 이름이 같이 쓴다 */
export const EXPORT_SOURCE_LABEL: Record<ExportSource, string> = {
  KAKAO_TALK: '카카오톡에서 가져오기',
  NOTION: '노션에서 가져오기',
  BROWSER_BOOKMARK: '브라우저 북마크에서 가져오기',
};

const EXPORTED_FROM: Record<ExportSource, string> = {
  KAKAO_TALK: '카카오톡에서',
  NOTION: '노션에서',
  BROWSER_BOOKMARK: '브라우저에서',
};

interface ExportFailureCopy {
  title: string;
  description: string;
}

/** 파일에서 링크를 찾지 못한 까닭 — 시안의 예외 케이스 표(5425:15241) 문구 */
export function exportFailureCopy(
  failure: ExportFileFailure,
  source: ExportSource,
): ExportFailureCopy {
  const copy: Record<ExportFileFailure, ExportFailureCopy> = {
    unreadable: {
      title: '파일을 읽지 못했어요',
      description: `${EXPORTED_FROM[source]} 내보낸 파일이 맞는지 확인해 주세요.`,
    },
    tooLarge: {
      title: '파일이 너무 커요',
      description: '50MB까지 올릴 수 있어요.',
    },
    noLinks: {
      title: '파일에서 링크를 찾지 못했어요',
      description: '링크가 있는 다른 파일을 골라 주세요.',
    },
  };
  return copy[failure];
}

// ── 내보내기 가이드 ────────────────────────────────────

/**
 * 카카오톡 가이드의 종류. 휴대폰 · 태블릿은 우리 앱인지 웹인지로도 가른다.
 * 리눅스 · 크롬북은 `otherPc`. 데스크톱 사이트로 연 안드로이드는 자기를 리눅스라고 알려, 손가락 입력이 있으면 `unknown` — 안드로이드 · iOS 를 직접 고르게 한다.
 * iPad 사파리는 자기를 맥이라고 알려(데스크톱 사이트 기본) 손가락 입력이 있는 맥이면 iOS 로 본다 — 맥에는 터치 화면이 없다.
 */
export function toKakaoTalkGuideKind({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>):
  KakaoTalkGuideKind | 'unknown' {
  const isApp = readAppVersion(userAgent) !== null;
  const ios = isApp ? 'iosApp' : 'iosWeb';
  if (/Android/i.test(userAgent)) return isApp ? 'androidApp' : 'androidWeb';
  if (/iPhone|iPad|iPod/i.test(userAgent)) return ios;
  if (/Macintosh/i.test(userAgent)) return maxTouchPoints > 1 ? ios : 'mac';
  if (/Windows NT/i.test(userAgent)) return 'windows';
  if (/CrOS/.test(userAgent) || maxTouchPoints === 0) return 'otherPc';
  return 'unknown';
}

/**
 * 파일을 고를 때 받을 형식(`accept`). 휴대폰만 정한다 — 정하지 않으면 사진 · 카메라가 먼저 나온다. 다른 기기는 빈 문자열(막지 않음)이다.
 * - 안드로이드: 받은 파일의 형식을 몰라도(`application/octet-stream`) 고를 수 있게 사진 · 동영상만 빠지도록 넓게 둔다.
 * - iPhone: 확장자로 적는다. 안드로이드처럼 넓게 적으면 zip 이 골라지지 않는다(iPhone 14 실측). 북마크(html)는 휴대폰에서 꺼져 있어 뺐다
 */
export function toExportFileAccept(userAgent: string) {
  if (/Android/i.test(userAgent)) return 'application/*,text/*';
  if (/iPhone/i.test(userAgent)) return '.zip,.txt,.csv';
  return '';
}

/** 이만큼(px) 옆으로 밀어야 단계를 넘긴다 — 누르다 살짝 움직인 것과 가른다 */
export const SWIPE_MIN_DISTANCE = 40;

/** 이만큼(px) 움직이면 누른 것이 아니라 끄는 것으로 본다 */
export const DRAG_START_DISTANCE = 5;

interface SwipeInput {
  index: number;
  count: number;
  /** 손을 뗀 자리 - 누른 자리. 왼쪽으로 밀면 음수 */
  distance: number;
}

/** 민 뒤 보일 단계 — 왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전. 처음과 끝에서는 그대로 둔다 */
export function stepAfterSwipe({ index, count, distance }: SwipeInput): number {
  if (Math.abs(distance) < SWIPE_MIN_DISTANCE) return index;
  return Math.min(Math.max(index + (distance < 0 ? 1 : -1), 0), count - 1);
}
