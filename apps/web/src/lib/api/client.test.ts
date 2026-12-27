import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { setAccessToken } from '@/lib/api/access-token';
import { ApiError } from '@/lib/api/api-error';
import { api } from '@/lib/api/client';

const itemSchema = z.object({ id: z.number(), title: z.string() });

const fetchMock = vi.fn<typeof fetch>();

function respond(status: number, body: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
  });
}

async function captureError(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('실패해야 하는데 성공했다');
}

/** fetch 에 넘긴 취소 신호가 울리면 그 이유로 실패시킨다 */
function rejectOnAbort(
  init: RequestInit | undefined,
  reject: (reason: unknown) => void,
) {
  const signal = init === undefined ? undefined : init.signal;
  if (signal === undefined || signal === null)
    throw new Error('취소 신호 없이 불렀다');
  signal.addEventListener('abort', () => reject(signal.reason));
}

beforeEach(() => {
  vi.stubEnv('API_URL', 'https://api.test');
  vi.stubGlobal('fetch', fetchMock);
  // 로그인해 토큰이 있는 상태 — 토큰이 없으면 요청 전에 재발급부터 한다(client-auth.test.ts)
  setAccessToken('test-token');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('api', () => {
  it('서버 봉투 { data } 를 벗기고 스키마대로 검사한 값을 돌려준다', async () => {
    fetchMock.mockResolvedValueOnce(
      respond(200, { data: { id: 1, title: '첫 글' } }),
    );

    await expect(api.get('/items/1', itemSchema)).resolves.toEqual({
      id: 1,
      title: '첫 글',
    });
  });

  it('브라우저에서는 같은 출처의 /api/v1 뒤에 경로를 붙이고, 비어 있는 쿼리 값은 빼고 배열은 같은 키로 여러 번 붙인다', async () => {
    fetchMock.mockResolvedValueOnce(respond(200, { data: [] }));

    await api.get('/items', z.array(itemSchema), {
      query: { page: 1, tag: ['a', 'b'], keyword: undefined },
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      `${window.location.origin}/api/v1/items?page=1&tag=a&tag=b`,
      expect.anything(),
    );
  });

  it('서버 실패 응답은 서버의 code·message 를 담은 ApiError 가 된다', async () => {
    fetchMock.mockResolvedValueOnce(
      respond(404, { code: 'ITEM_NOT_FOUND', message: '글을 찾을 수 없어요' }),
    );

    const error = await captureError(api.get('/items/9', itemSchema));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: 'http',
      status: 404,
      code: 'ITEM_NOT_FOUND',
      message: '글을 찾을 수 없어요',
      isPermanent: true,
    });
  });

  it('408·429 는 4xx 여도 다시 시도할 수 있는 실패로 본다', async () => {
    fetchMock
      .mockResolvedValueOnce(respond(429, undefined))
      .mockResolvedValueOnce(respond(408, undefined));

    const tooMany = await captureError(api.get('/items/1', itemSchema));
    const timedOut = await captureError(api.get('/items/1', itemSchema));

    expect(tooMany).toMatchObject({ status: 429, isPermanent: false });
    expect(timedOut).toMatchObject({ status: 408, isPermanent: false });
  });

  it('응답이 계약과 다르면 validation 에러가 되고, 어느 필드인지 기록한다', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(respond(200, { data: { id: 1 } }));

    const error = await captureError(api.get('/items/1', itemSchema));

    expect(error).toMatchObject({ kind: 'validation', status: 200 });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('title'));
    log.mockRestore();
  });

  it('파일은 JSON 으로 바꾸지 않고, 칸을 나누는 값은 브라우저가 정하게 둔다', async () => {
    fetchMock.mockResolvedValueOnce(
      respond(201, { data: { id: 1, title: '첫 글' } }),
    );
    const body = new FormData();
    body.append('file', new Blob(['a']));

    await api.post('/files', itemSchema, { body });

    const [, init] = fetchMock.mock.calls[0];
    if (init === undefined) throw new Error('요청 설정 없이 불렀다');
    expect(init.body).toBe(body);
    expect(new Headers(init.headers).has('Content-Type')).toBe(false);
  });

  it('응답을 못 받으면 network 에러가 된다', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const error = await captureError(api.get('/items/1', itemSchema));

    expect(error).toMatchObject({ kind: 'network', status: null });
  });

  it('정해진 시간 안에 응답이 없으면 timeout 에러가 된다', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementationOnce(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          rejectOnAbort(init, reject);
        }),
    );

    const pending = captureError(
      api.get('/items/1', itemSchema, { timeoutMs: 1_000 }),
    );
    await vi.advanceTimersByTimeAsync(1_000);

    expect(await pending).toMatchObject({ kind: 'timeout' });
  });

  it('keepalive 로 보낸 기록 요청은 fetch 에 keepalive 를 넘긴다', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await api.post('/items/1/view', z.null(), {
      body: { entryPath: 'COLLECTION' },
      keepalive: true,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/items/1/view'),
      expect.objectContaining({ keepalive: true, method: 'POST' }),
    );
  });

  it('Next 서버에서는 서버 API 주소로 바로 부른다', async () => {
    vi.stubGlobal('window', undefined);
    fetchMock.mockResolvedValueOnce(respond(200, { data: null }));

    await api.post('/items', z.null(), { body: { title: '새 글' } });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test/api/v1/items',
      expect.anything(),
    );
  });

  it('본문 없는 성공 응답은 z.null() 스키마로 받는다', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(api.delete('/items/1', z.null())).resolves.toBeNull();
  });
});
