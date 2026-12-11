// 잡으려는 실패: 로그인 지우기 뒤 토큰이 남음, 로그인 지우기가 화면을 옮김(옮기기는 부르는 쪽이 한다),
// 재발급이 응답 없이 멈춰 401 을 받은 요청이 끝없이 기다림,
// 재발급 요청이 끊겨(탭 닫기 · 시간 제한) 서버가 바꾼 리프레시 쿠키를 못 받음(#300)
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAccessToken, setAccessToken } from '@/lib/api/access-token';
import { clearSession, refreshAccessToken } from '@/lib/api/session';

const fetchMock = vi.fn<typeof fetch>();
const assignMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('location', { ...window.location, assign: assignMock });
  setAccessToken('token');
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  assignMock.mockReset();
  window.localStorage.clear();
});

describe('clearSession', () => {
  it('성공하면 토큰을 지우고 화면은 옮기지 않는다', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await clearSession();

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/auth/logout',
      expect.anything(),
    );
    expect(getAccessToken()).toBeNull();
    expect(assignMock).not.toHaveBeenCalled();
  });

  it('실패하면 토큰은 지우고 실패를 던진다', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ code: 'X', message: '실패' }), {
        status: 502,
      }),
    );

    await expect(clearSession()).rejects.toMatchObject({ status: 502 });
    expect(getAccessToken()).toBeNull();
    expect(assignMock).not.toHaveBeenCalled();
  });
});

describe('시간 제한', () => {
  it('로그아웃 요청은 시간 제한 신호를 달고 보낸다', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    await clearSession().catch(() => undefined);

    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      signal: expect.any(AbortSignal),
    });
  });

  it('재발급 요청은 끊는 신호 없이 탭을 닫아도 끝까지 가게(keepalive) 보낸다', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    await refreshAccessToken();

    const [, init] = fetchMock.mock.calls[0];
    expect(init).toMatchObject({ keepalive: true });
    expect(init).not.toHaveProperty('signal');
  });

  it('재발급이 10초 안에 안 끝나면 기다림만 시간 초과로 끝내고 요청은 그대로 둔다', async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockReturnValueOnce(new Promise<Response>(() => {}));

      const refreshing = refreshAccessToken();
      const settled = expect(refreshing).rejects.toMatchObject({
        kind: 'timeout',
      });
      await vi.advanceTimersByTimeAsync(10_000);
      await settled;
    } finally {
      vi.useRealTimers();
    }
  });

  it('재발급이 시간 초과로 끊기면 시간 초과 오류를 던지고, 다음 재발급은 새로 보낸다', async () => {
    fetchMock.mockRejectedValueOnce(
      new DOMException('응답 시간 초과', 'TimeoutError'),
    );

    await expect(refreshAccessToken()).rejects.toMatchObject({
      kind: 'timeout',
    });

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
    await expect(refreshAccessToken()).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
