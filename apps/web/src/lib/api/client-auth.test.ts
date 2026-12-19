// 잡으려는 실패: 토큰이 요청에 안 실림, 401 뒤 재발급 없이 실패, 동시 401 마다 재발급해 리프레시 토큰 회전이 꼬임,
// 로그인이 끝났는데 로그인 화면으로 안 감, 재발급 연결 실패를 로그아웃으로 오판,
// 토큰이 없을 때 401 을 받으려고 요청부터 보내 한 번 헛돎(#354),
// 재발급 뒤 다시 401 이면 표시 쿠키가 남아 로그인 화면과 원래 화면 사이를 맴돎 · 쿠키를 못 지웠는데 옮기는 중으로 표시해 화면이 안내 없이 멈춤(#67)
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { getAccessToken, setAccessToken } from '@/lib/api/access-token';
import { SessionExpiredError } from '@/lib/api/api-error';
import { api } from '@/lib/api/client';
import { AUTH_ROUTES } from '@/lib/api/session-routes';

const itemSchema = z.object({ id: z.number() });

const fetchMock = vi.fn<typeof fetch>();
const assignMock = vi.fn();

function respond(status: number, body: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
  });
}

const UNAUTHORIZED = {
  code: 'AUTH_TOKEN_EXPIRED',
  message: '로그인 시간이 지났습니다.',
};

function authHeaderOf(call: number) {
  const args = fetchMock.mock.calls[call];
  if (args === undefined) throw new Error(`${call}번째 요청이 없다`);
  const [, init] = args;
  return new Headers(init === undefined ? undefined : init.headers).get(
    'Authorization',
  );
}

function isRefresh(input: Parameters<typeof fetch>[0]) {
  return String(input) === AUTH_ROUTES.refresh;
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('location', {
    ...window.location,
    assign: assignMock,
    pathname: '/items',
    search: '?tab=1',
  });
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  assignMock.mockReset();
});

describe('api 인증', () => {
  it('저장된 액세스 토큰을 Bearer 로 싣는다', async () => {
    setAccessToken('old-token');
    fetchMock.mockResolvedValueOnce(respond(200, { data: { id: 1 } }));

    await api.get('/items/1', itemSchema);

    expect(authHeaderOf(0)).toBe('Bearer old-token');
  });

  it('401 이면 재발급한 토큰을 저장하고 원래 요청을 한 번 다시 보낸다', async () => {
    setAccessToken('old-token');
    fetchMock
      .mockResolvedValueOnce(respond(401, UNAUTHORIZED))
      .mockResolvedValueOnce(
        respond(200, { data: { accessToken: 'new-token' } }),
      )
      .mockResolvedValueOnce(respond(200, { data: { id: 1 } }));

    await expect(api.get('/items/1', itemSchema)).resolves.toEqual({ id: 1 });

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      AUTH_ROUTES.refresh,
      expect.anything(),
    );
    expect(authHeaderOf(2)).toBe('Bearer new-token');
    expect(getAccessToken()).toBe('new-token');
  });

  it('동시에 여러 요청이 401 을 받아도 재발급은 한 번만 한다', async () => {
    setAccessToken('old-token');
    fetchMock.mockImplementation(async (input, init) => {
      if (isRefresh(input))
        return respond(200, { data: { accessToken: 'new-token' } });
      const auth = new Headers(
        init === undefined ? undefined : init.headers,
      ).get('Authorization');
      return auth === 'Bearer new-token'
        ? respond(200, { data: { id: 1 } })
        : respond(401, UNAUTHORIZED);
    });

    await Promise.all([
      api.get('/items/1', itemSchema),
      api.get('/items/2', itemSchema),
      api.get('/items/3', itemSchema),
    ]);

    const refreshCalls = fetchMock.mock.calls.filter(([input]) =>
      isRefresh(input),
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it('토큰이 없으면 요청 전에 재발급하고, 받은 토큰으로 한 번만 보낸다', async () => {
    fetchMock
      .mockResolvedValueOnce(
        respond(200, { data: { accessToken: 'new-token' } }),
      )
      .mockResolvedValueOnce(respond(200, { data: { id: 1 } }));

    await expect(api.get('/items/1', itemSchema)).resolves.toEqual({ id: 1 });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      AUTH_ROUTES.refresh,
      expect.anything(),
    );
    expect(authHeaderOf(1)).toBe('Bearer new-token');
    expect(getAccessToken()).toBe('new-token');
  });

  it('토큰 없이 동시에 여러 요청이 와도 재발급은 한 번만 하고, 토큰 없이 나가는 요청이 없다', async () => {
    fetchMock.mockImplementation(async (input) =>
      isRefresh(input)
        ? respond(200, { data: { accessToken: 'new-token' } })
        : respond(200, { data: { id: 1 } }),
    );

    await Promise.all([
      api.get('/items/1', itemSchema),
      api.get('/items/2', itemSchema),
    ]);

    const refreshCalls = fetchMock.mock.calls.filter(([input]) =>
      isRefresh(input),
    );
    expect(refreshCalls).toHaveLength(1);
    expect([authHeaderOf(1), authHeaderOf(2)]).toEqual([
      'Bearer new-token',
      'Bearer new-token',
    ]);
  });

  it('토큰이 없는데 재발급이 401 이면 요청을 보내지 않고, 보던 곳을 들고 로그인 화면으로 보낸다', async () => {
    fetchMock.mockResolvedValueOnce(
      respond(401, { code: 'AUTH_INVALID_REFRESH_TOKEN', message: '만료' }),
    );

    await expect(api.get('/items/1', itemSchema)).rejects.toBeInstanceOf(
      SessionExpiredError,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(assignMock).toHaveBeenCalledWith('/login?next=%2Fitems%3Ftab%3D1');
  });

  it('토큰이 없는데 재발급 요청이 연결에 실패하면 로그아웃시키지 않고 연결 실패로 알린다', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(api.get('/items/1', itemSchema)).rejects.toMatchObject({
      kind: 'network',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(assignMock).not.toHaveBeenCalled();
  });

  it('먼저 재발급한 토큰으로 보낸 요청도 401 이면 또 재발급하지 않고, 쿠키까지 지운 뒤 로그인 화면으로 보낸다', async () => {
    fetchMock
      .mockResolvedValueOnce(
        respond(200, { data: { accessToken: 'new-token' } }),
      )
      .mockResolvedValueOnce(respond(401, UNAUTHORIZED))
      .mockResolvedValueOnce(respond(204, undefined));

    await expect(api.get('/items/1', itemSchema)).rejects.toBeInstanceOf(
      SessionExpiredError,
    );

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      AUTH_ROUTES.logout,
      expect.objectContaining({ method: 'POST' }),
    );
    expect(assignMock).toHaveBeenCalledWith('/login?next=%2Fitems%3Ftab%3D1');
  });

  it('재발급도 401 이면 토큰을 지우고, 보던 곳을 들고 로그인 화면으로 보낸다', async () => {
    setAccessToken('old-token');
    fetchMock
      .mockResolvedValueOnce(respond(401, UNAUTHORIZED))
      .mockResolvedValueOnce(
        respond(401, { code: 'AUTH_INVALID_REFRESH_TOKEN', message: '만료' }),
      );

    await expect(api.get('/items/1', itemSchema)).rejects.toBeInstanceOf(
      SessionExpiredError,
    );

    expect(getAccessToken()).toBeNull();
    expect(assignMock).toHaveBeenCalledWith('/login?next=%2Fitems%3Ftab%3D1');
  });

  it('재발급 요청이 연결에 실패하면 로그아웃시키지 않고 연결 실패로 알린다', async () => {
    setAccessToken('old-token');
    fetchMock
      .mockResolvedValueOnce(respond(401, UNAUTHORIZED))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(api.get('/items/1', itemSchema)).rejects.toMatchObject({
      kind: 'network',
    });

    expect(getAccessToken()).toBe('old-token');
    expect(assignMock).not.toHaveBeenCalled();
  });

  it('다시 보낸 요청도 401 이면 또 재발급하지 않고, 쿠키까지 지운 뒤 보던 곳을 들고 로그인 화면으로 보낸다', async () => {
    setAccessToken('old-token');
    fetchMock
      .mockResolvedValueOnce(respond(401, UNAUTHORIZED))
      .mockResolvedValueOnce(
        respond(200, { data: { accessToken: 'new-token' } }),
      )
      .mockResolvedValueOnce(respond(401, UNAUTHORIZED))
      .mockResolvedValueOnce(respond(204, undefined));

    await expect(api.get('/items/1', itemSchema)).rejects.toBeInstanceOf(
      SessionExpiredError,
    );

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      AUTH_ROUTES.logout,
      expect.objectContaining({ method: 'POST' }),
    );
    expect(getAccessToken()).toBeNull();
    expect(assignMock).toHaveBeenCalledWith('/login?next=%2Fitems%3Ftab%3D1');
  });

  it('다시 보낸 요청도 401 인데 쿠키를 지우지 못하면 로그인 화면으로 보내지 않고 그 401 을 던진다', async () => {
    setAccessToken('old-token');
    fetchMock
      .mockResolvedValueOnce(respond(401, UNAUTHORIZED))
      .mockResolvedValueOnce(
        respond(200, { data: { accessToken: 'new-token' } }),
      )
      .mockResolvedValueOnce(respond(401, UNAUTHORIZED))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const error = await api.get('/items/1', itemSchema).catch((e) => e);

    expect(error).not.toBeInstanceOf(SessionExpiredError);
    expect(error).toMatchObject({ status: 401 });
    expect(assignMock).not.toHaveBeenCalled();
  });
});
