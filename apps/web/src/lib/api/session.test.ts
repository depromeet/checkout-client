// 잡으려는 실패: 로그아웃 뒤 토큰이 남음, 로그아웃이 실패했는데 로그인 화면으로 감,
// 재발급이 응답 없이 멈춰 401 을 받은 요청이 끝없이 기다림
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAccessToken, setAccessToken } from '@/lib/api/access-token';
import { logout, refreshAccessToken } from '@/lib/api/session';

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

describe('logout', () => {
  it('성공하면 토큰을 지우고 안내 없이 로그인 화면으로 간다', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await logout();

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/auth/logout',
      expect.anything(),
    );
    expect(getAccessToken()).toBeNull();
    expect(assignMock).toHaveBeenCalledWith('/login');
  });

  it('실패하면 토큰은 지우되 이동하지 않고 실패를 던진다', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ code: 'X', message: '실패' }), {
        status: 502,
      }),
    );

    await expect(logout()).rejects.toMatchObject({ status: 502 });
    expect(getAccessToken()).toBeNull();
    expect(assignMock).not.toHaveBeenCalled();
  });
});

describe('시간 제한', () => {
  it('재발급 · 로그아웃 요청은 시간 제한 신호를 달고 보낸다', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    await refreshAccessToken();
    await logout().catch(() => undefined);

    for (const [, init] of fetchMock.mock.calls) {
      expect(init).toMatchObject({ signal: expect.any(AbortSignal) });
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
