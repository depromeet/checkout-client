// @vitest-environment node
// 잡으려는 실패: 앱이 공유받은 파일을 기존 읽기 함수가 못 읽는 것, 사진이 든 zip 을 통째로 받아 오는 것,
// 나눠 받은 조각의 순서 · 경계가 어긋나 글이 깨지는 것, 파일이 없거나 앱이 답하지 않을 때 끝없이 기다리는 것
// jsdom 의 Blob 에는 arrayBuffer 가 없어 node 로 돌린다
import { strToU8, type Zippable, zipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  parseWebToAppMessage,
  SHARED_FILE_PART_MAX_BYTES,
  toAppUserAgent,
} from '@checkout/shared';

import { parseKakaoExport } from '@/features/bulk-import/kakao-export';
import {
  canReceiveSharedFile,
  deleteSharedFile,
  openSharedFile,
} from '@/features/bulk-import/shared-file';

const MESSAGE =
  '2026년 12월 30일 오후 1:05, 보낸이 : https://example.com/article\n';

/** 앱이 가진 파일. null 이면 공유받은 파일이 없다 */
let appFile: Uint8Array | null;
let sentBytes: number;

/** 앱 셸처럼 부탁받은 구간을 읽어 `CheckOutBridge` 로 돌려준다 */
function answer(data: string) {
  const message = parseWebToAppMessage(data);
  if (message === null) throw new Error('앱이 모르는 메시지다');
  if (message.type === 'DELETE_SHARED_FILE') appFile = null;
  if (message.type !== 'READ_SHARED_FILE') return;
  const { requestId, offset, length } = message.payload;
  const bytes =
    appFile === null ? null : appFile.subarray(offset, offset + length);
  sentBytes += bytes === null ? 0 : bytes.length;
  const part =
    appFile === null || bytes === null
      ? null
      : {
          fileSize: appFile.length,
          data: Buffer.from(bytes).toString('base64'),
        };
  const receiver: unknown = Reflect.get(window, 'CheckOutBridge');
  if (typeof receiver !== 'object' || receiver === null)
    throw new Error('받는 쪽이 없다');
  queueMicrotask(() =>
    Reflect.apply(Reflect.get(receiver, 'receive'), receiver, [
      JSON.stringify({
        type: 'SHARED_FILE_PART',
        payload: { requestId, part },
      }),
    ]),
  );
}

beforeEach(() => {
  appFile = null;
  sentBytes = 0;
  const appWindow = new EventTarget();
  Reflect.set(appWindow, 'ReactNativeWebView', { postMessage: answer });
  vi.stubGlobal('window', appWindow);
  vi.stubGlobal('navigator', { userAgent: toAppUserAgent('1.2.0') });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function parseSharedFile() {
  const file = await openSharedFile();
  if (file === null) throw new Error('공유받은 파일이 없다');
  return parseKakaoExport(file);
}

const zipOf = (files: Zippable) => zipSync(files);

describe('openSharedFile', () => {
  it('Android 의 .txt 를 읽는다', async () => {
    appFile = strToU8(`\uFEFF저장한 날짜\n\n${MESSAGE}`);
    expect(await parseSharedFile()).toMatchObject({
      kind: 'links',
      links: [{ url: 'https://example.com/article' }],
    });
  });

  it('한 번에 받을 수 있는 크기를 넘으면 나눠 받아 이어 붙인다 — 조각 경계에 걸린 한글도 깨지지 않는다', async () => {
    const filler = '2026년 12월 30일 오후 1:05, 보낸이 : 가나다\n';
    const text = filler.repeat(
      Math.ceil((SHARED_FILE_PART_MAX_BYTES * 2) / strToU8(filler).length),
    );
    appFile = strToU8(text + MESSAGE);
    const file = await openSharedFile();
    if (file === null) throw new Error('공유받은 파일이 없다');

    expect(file.size).toBe(appFile.length);
    expect(Buffer.from(await file.arrayBuffer()).equals(appFile)).toBe(true);
  });

  it('iPhone 의 zip 은 대화만 받아 오고 사진은 받지 않는다', async () => {
    const photo = new Uint8Array(3 * SHARED_FILE_PART_MAX_BYTES);
    appFile = zipOf({
      'photo.jpg': [photo, { level: 0 }],
      'KakaoTalkChats.txt': strToU8(MESSAGE),
    });
    expect((await parseSharedFile()).kind).toBe('links');
    expect(sentBytes).toBeLessThan(SHARED_FILE_PART_MAX_BYTES);
  });

  it('대화 파일이 아니면 읽을 수 없음으로 끝난다', async () => {
    appFile = strToU8('%PDF-1.7');
    expect(await parseSharedFile()).toEqual({ kind: 'unreadable' });
  });

  it('공유받은 파일이 없거나 지웠으면 null 이다', async () => {
    expect(await openSharedFile()).toBeNull();
    appFile = strToU8(MESSAGE);
    deleteSharedFile();
    expect(await openSharedFile()).toBeNull();
  });

  it('앱이 답하지 않으면 기다리기를 그만두고 null 이다', async () => {
    vi.useFakeTimers();
    Reflect.deleteProperty(window, 'ReactNativeWebView');
    const opened = openSharedFile();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await opened).toBeNull();
  });
});

describe('canReceiveSharedFile', () => {
  it('파일을 공유받는 앱만 참이다 — 그 전 앱과 브라우저는 거짓', () => {
    expect(canReceiveSharedFile(toAppUserAgent('1.2.0'))).toBe(true);
    expect(canReceiveSharedFile(toAppUserAgent('1.1.0'))).toBe(false);
    expect(canReceiveSharedFile('Mozilla/5.0')).toBe(false);
  });
});
