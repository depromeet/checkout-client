import {
  type AppToWebMessage,
  isAppVersionAtLeast,
  readAppVersion,
  SHARED_FILE_PART_MAX_BYTES,
} from '@checkout/shared';

import { sendToApp, subscribeAppMessages } from '@/lib/app-bridge';

// 앱이 공유받은 카카오톡 파일을 웹에서 읽는다(결정 기록 0037). 파일은 기기에 그대로 있고, 읽는 구간만 앱에 부탁해 받는다.

/** 카카오톡 파일을 공유받을 수 있는 가장 낮은 앱 버전 — 그 전 앱은 파일을 공유할 때 CheckOut 이 나오지 않고, 아래 부탁에도 답하지 않는다 */
const SHARED_FILE_MIN_APP_VERSION = '1.2.0';

/** 이 앱이 카카오톡 파일을 공유받을 수 있나. 브라우저면 false */
export function canReceiveSharedFile(userAgent: string): boolean {
  const appVersion = readAppVersion(userAgent);
  return (
    appVersion !== null &&
    isAppVersionAtLeast(appVersion, SHARED_FILE_MIN_APP_VERSION)
  );
}

/** 앱이 답하지 않으면 읽지 못한 것으로 본다 */
const READ_TIMEOUT_MS = 10_000;

type Part = Extract<
  AppToWebMessage,
  { type: 'SHARED_FILE_PART' }
>['payload']['part'];

function requestPart(offset: number, length: number): Promise<Part> {
  const requestId = crypto.randomUUID();
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      unsubscribe();
    };
    const timer = setTimeout(() => {
      stop();
      reject(new Error('앱이 공유받은 파일을 읽어 주지 않았습니다'));
    }, READ_TIMEOUT_MS);
    const unsubscribe = subscribeAppMessages((message) => {
      if (message.type !== 'SHARED_FILE_PART') return;
      if (message.payload.requestId !== requestId) return;
      stop();
      resolve(message.payload.part);
    });
    sendToApp({
      type: 'READ_SHARED_FILE',
      payload: { requestId, offset, length },
    });
  });
}

/**
 * 기기에 있는 파일의 한 구간. `slice` 는 읽지 않고 구간만 좁히고, `arrayBuffer` 를 부를 때 앱에서 받는다 —
 * 사진이 든 수백 MB zip 도 `parseKakaoExport` 가 읽는 목록과 대화만 넘어온다.
 * 브라우저가 가진 내용은 비어 있어 `FileReader` · `FormData` · `text()` · `stream()` 으로는 읽지 못한다.
 */
class SharedFile extends File {
  readonly #start: number;
  readonly #end: number;

  constructor(start: number, end: number) {
    super([], 'shared-file');
    this.#start = start;
    this.#end = end;
  }

  override get size() {
    return this.#end - this.#start;
  }

  override slice(start = 0, end = this.size) {
    const from = toPosition(start, this.size);
    const to = Math.max(toPosition(end, this.size), from);
    return new SharedFile(this.#start + from, this.#start + to);
  }

  override async arrayBuffer() {
    const bytes = new Uint8Array(this.size);
    for (let at = 0; at < bytes.length; at += SHARED_FILE_PART_MAX_BYTES) {
      const length = Math.min(bytes.length - at, SHARED_FILE_PART_MAX_BYTES);
      const part = await requestPart(this.#start + at, length);
      if (part === null) throw new Error('공유받은 파일이 없습니다');
      const data = fromBase64(part.data);
      if (data.length !== length)
        throw new Error('공유받은 파일이 읽는 중에 바뀌었습니다');
      bytes.set(data, at);
    }
    return bytes.buffer;
  }
}

/** `Blob.slice` 처럼 음수는 끝에서부터 센다 */
function toPosition(value: number, size: number) {
  return value < 0 ? Math.max(size + value, 0) : Math.min(value, size);
}

function fromBase64(data: string) {
  const text = atob(data);
  const bytes = new Uint8Array(text.length);
  for (let at = 0; at < text.length; at += 1) bytes[at] = text.charCodeAt(at);
  return bytes;
}

/**
 * 앱이 공유받은 파일. 없거나 공유받지 못하는 곳(브라우저 · 옛 앱)이면 null. `parseKakaoExport` 에 그대로 넘긴다.
 * 다 읽었거나 그만둘 때 `deleteSharedFile` 을 부른다 — 그 전에는 화면을 다시 불러와도 다시 읽을 수 있다.
 */
export async function openSharedFile(): Promise<File | null> {
  if (!canReceiveSharedFile(navigator.userAgent)) return null;
  const part = await requestPart(0, 0).catch(() => null);
  return part === null ? null : new SharedFile(0, part.fileSize);
}

/** 앱이 기기에 둔 공유받은 파일을 지운다 */
export function deleteSharedFile() {
  sendToApp({ type: 'DELETE_SHARED_FILE' });
}
