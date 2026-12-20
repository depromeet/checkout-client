// @vitest-environment node
// 잡으려는 실패: state 가 다른 콜백의 코드를 서버에 보냄(로그인 CSRF), 리프레시 쿠키가 httpOnly · Path=/auth 가 아님,
// 쓸 수 없는 리프레시 쿠키가 남음, 다른 출처의 POST 로 재발급 · 로그아웃이 됨, 카카오 인가 주소의 값이 틀림,
// 로그인됨 표시 쿠키가 리프레시 쿠키와 같이 심기거나 지워지지 않아 proxy 가 로그인 여부를 잘못 가름,
// 카카오 JavaScript 키가 없는 배포에서 카카오톡 로그인 시작이 던져 서버 오류가 남거나 쓰이지 않을 state 쿠키를 심음,
// 다른 출처의 POST 가 카카오톡 로그인 state 를 덮어씀
import { NextRequest } from 'next/server';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GET as kakaoCallback } from '@/app/auth/kakao/callback/route';
import { GET as kakaoLogin } from '@/app/auth/kakao/login/route';
import { POST as kakaoSdkLogin } from '@/app/auth/kakao/sdk-login/route';
import { POST as logout } from '@/app/auth/logout/route';
import { POST as refresh } from '@/app/auth/refresh/route';
import { kakaoSdkLoginResponseSchema } from '@/features/auth/api/kakao-sdk-login.schema';

const ORIGIN = 'https://web.test';
const fetchMock = vi.fn<typeof fetch>();

function respond(status: number, body: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
  });
}

const TOKENS = {
  accessToken: 'access-1',
  accessTokenExpiresAt: '2026-12-01T10:30:00Z',
  refreshToken: 'refresh-1',
  refreshTokenExpiresAt: '2026-12-15T10:00:00Z',
};

const LOGIN = {
  memberId: 1,
  newMember: false,
  termsAgreementRequired: false,
  ...TOKENS,
};

function request(
  path: string,
  init: { method?: string; cookie?: string; origin?: string } = {},
) {
  const headers = new Headers();
  if (init.cookie !== undefined) headers.set('cookie', init.cookie);
  if (init.origin !== undefined) headers.set('origin', init.origin);
  return new NextRequest(`${ORIGIN}${path}`, {
    method: init.method ?? 'GET',
    headers,
  });
}

function stateCookie(state: string, next: string) {
  return `checkout_oauth_state=${encodeURIComponent(JSON.stringify({ state, next }))}`;
}

function setCookieOf(response: Response) {
  return response.headers.getSetCookie().join('\n');
}

/** 쿠키 한 줄의 값과 속성 — 속성은 순서와 상관없이 본다 */
function cookieOf(response: Response, name: string) {
  const line =
    response.headers
      .getSetCookie()
      .find((cookie) => cookie.startsWith(`${name}=`)) ?? '';
  const [pair = '', ...attributes] = line.split('; ');
  return { value: pair.slice(`${name}=`.length), attributes };
}

function refreshCookieOf(response: Response) {
  return cookieOf(response, 'checkout_refresh');
}

/** 로그인됨 표시 — proxy 가 읽는다 */
function sessionCookieOf(response: Response) {
  return cookieOf(response, 'checkout_session');
}

beforeEach(() => {
  vi.stubEnv('API_URL', 'https://api.test');
  vi.stubEnv('KAKAO_REST_API_KEY', 'kakao-key');
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('GET /auth/kakao/login', () => {
  it('카카오 인가 화면으로 보내고, 같은 state 와 돌아갈 곳을 쿠키에 남긴다', () => {
    const response = kakaoLogin(request('/auth/kakao/login?next=/items'));

    const location = new URL(response.headers.get('location') ?? '');
    expect(location.origin + location.pathname).toBe(
      'https://kauth.kakao.com/oauth/authorize',
    );
    expect(location.searchParams.get('client_id')).toBe('kakao-key');
    expect(location.searchParams.get('redirect_uri')).toBe(
      `${ORIGIN}/auth/kakao/callback`,
    );
    expect(location.searchParams.get('response_type')).toBe('code');

    const state = location.searchParams.get('state') ?? '';
    const saved = response.cookies.get('checkout_oauth_state');
    if (saved === undefined) throw new Error('state 쿠키를 심지 않았다');
    expect(JSON.parse(saved.value)).toEqual({ state, next: '/items' });
    expect(setCookieOf(response)).toMatch(/HttpOnly/i);
  });
});

describe('POST /auth/kakao/sdk-login', () => {
  it('다른 출처에서 온 요청은 state 쿠키 없이 403', () => {
    vi.stubEnv('KAKAO_JAVASCRIPT_KEY', 'kakao-js-key');

    const response = kakaoSdkLogin(
      request('/auth/kakao/sdk-login?next=/items', {
        method: 'POST',
        origin: 'https://evil.com',
      }),
    );

    expect(response.status).toBe(403);
    expect(response.cookies.get('checkout_oauth_state')).toBeUndefined();
  });

  it('키가 없으면 state 쿠키 없이 503 이다 — 버튼이 링크 방식으로 간다', () => {
    const response = kakaoSdkLogin(
      request('/auth/kakao/sdk-login?next=/items', {
        method: 'POST',
        origin: ORIGIN,
      }),
    );

    expect(response.status).toBe(503);
    expect(response.cookies.get('checkout_oauth_state')).toBeUndefined();
  });

  it('SDK 에 넘길 값을 주고, 같은 state 와 돌아갈 곳을 쿠키에 남긴다', async () => {
    vi.stubEnv('KAKAO_JAVASCRIPT_KEY', 'kakao-js-key');

    const response = kakaoSdkLogin(
      request('/auth/kakao/sdk-login?next=/items', {
        method: 'POST',
        origin: ORIGIN,
      }),
    );

    const { data } = kakaoSdkLoginResponseSchema.parse(await response.json());
    expect(data.javascriptKey).toBe('kakao-js-key');
    expect(data.redirectUri).toBe(`${ORIGIN}/auth/kakao/callback`);
    const saved = response.cookies.get('checkout_oauth_state');
    if (saved === undefined) throw new Error('state 쿠키를 심지 않았다');
    expect(JSON.parse(saved.value)).toEqual({
      state: data.state,
      next: '/items',
    });
  });
});

describe('GET /auth/kakao/callback', () => {
  it('약관 동의가 남았으면 가입 동의로 보내고, 동의 뒤 돌아갈 곳을 넘긴다', async () => {
    fetchMock.mockResolvedValueOnce(
      respond(200, { data: { ...LOGIN, termsAgreementRequired: true } }),
    );

    const response = await kakaoCallback(
      request('/auth/kakao/callback?code=c1&state=s1', {
        cookie: stateCookie('s1', '/items'),
      }),
    );

    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/signup/consent?next=%2Fitems`,
    );
    // 가입 동의 화면이 약관 동의(A-4)를 부르려면 로그인이 돼 있어야 한다
    expect(refreshCookieOf(response).value).toBe('refresh-1');
  });

  it('state 가 같으면 서버에 로그인하고, 리프레시 토큰을 httpOnly 쿠키로 심고 돌아갈 곳으로 보낸다', async () => {
    fetchMock.mockResolvedValueOnce(respond(200, { data: LOGIN }));

    const response = await kakaoCallback(
      request('/auth/kakao/callback?code=c1&state=s1', {
        cookie: stateCookie('s1', '/items'),
      }),
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.test/api/v1/auth/kakao/login',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      expect.objectContaining({
        body:
          // 카카오 인가 요청에 보낸 것과 같은 콜백 주소를 같이 보낸다
          JSON.stringify({
            code: 'c1',
            redirectUri: `${ORIGIN}/auth/kakao/callback`,
          }),
      }),
    );
    expect(response.headers.get('location')).toBe(`${ORIGIN}/items`);
    const cookies = setCookieOf(response);
    const refreshCookie = refreshCookieOf(response);
    expect(refreshCookie.value).toBe('refresh-1');
    expect(refreshCookie.attributes).toEqual(
      expect.arrayContaining([
        'Path=/auth',
        'HttpOnly',
        'Secure',
        'SameSite=lax',
        // 서버가 준 리프레시 만료 시각에 맞춘다
        `Expires=${new Date(TOKENS.refreshTokenExpiresAt).toUTCString()}`,
      ]),
    );
    // 로그인됨 표시는 토큰 없이 모든 경로에, 리프레시와 같은 만료로
    expect(sessionCookieOf(response)).toEqual({
      value: '1',
      attributes: expect.arrayContaining([
        'Path=/',
        'HttpOnly',
        `Expires=${new Date(TOKENS.refreshTokenExpiresAt).toUTCString()}`,
      ]),
    });
    // 액세스 토큰은 쿠키 · 주소로 넘기지 않는다
    expect(cookies).not.toContain('access-1');
    expect(response.headers.get('location')).not.toContain('access-1');
  });

  it('state 가 다르면 서버에 코드를 보내지 않고 로그인 실패로 돌려보낸다', async () => {
    const response = await kakaoCallback(
      request('/auth/kakao/callback?code=c1&state=other', {
        cookie: stateCookie('s1', '/items'),
      }),
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/login?error=AUTH_INVALID_OAUTH_CODE&next=%2Fitems`,
    );
  });

  it('state 쿠키가 없으면(만료 · 다른 브라우저) 로그인 실패로 돌려보낸다', async () => {
    const response = await kakaoCallback(
      request('/auth/kakao/callback?code=c1&state=s1'),
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/login?error=AUTH_INVALID_OAUTH_CODE`,
    );
  });

  it('사용자가 카카오 화면에서 취소하면 실패 문구 없이 로그인 화면으로 돌아간다', async () => {
    const response = await kakaoCallback(
      request('/auth/kakao/callback?error=access_denied&state=s1', {
        cookie: stateCookie('s1', '/items'),
      }),
    );

    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/login?next=%2Fitems`,
    );
  });

  it('서버가 인가 코드를 거절하면 서버 코드를, 서버에 닿지 못하면 "연결 못 함"을 싣는다', async () => {
    fetchMock
      .mockResolvedValueOnce(
        respond(400, { code: 'AUTH_INVALID_OAUTH_CODE', message: 'x' }),
      )
      .mockRejectedValueOnce(new TypeError('fetch failed'));

    const rejected = await kakaoCallback(
      request('/auth/kakao/callback?code=c1&state=s1', {
        cookie: stateCookie('s1', '/'),
      }),
    );
    const unreachable = await kakaoCallback(
      request('/auth/kakao/callback?code=c1&state=s1', {
        cookie: stateCookie('s1', '/'),
      }),
    );

    expect(rejected.headers.get('location')).toBe(
      `${ORIGIN}/login?error=AUTH_INVALID_OAUTH_CODE`,
    );
    expect(unreachable.headers.get('location')).toBe(
      `${ORIGIN}/login?error=AUTH_OAUTH_UNAVAILABLE`,
    );
    expect(setCookieOf(rejected)).not.toContain('checkout_refresh=');
  });

  it('서버 허용 목록에 없는 콜백 주소면 그 코드를 싣는다', async () => {
    fetchMock.mockResolvedValueOnce(
      respond(400, { code: 'AUTH_REDIRECT_URI_NOT_ALLOWED', message: 'x' }),
    );

    const response = await kakaoCallback(
      request('/auth/kakao/callback?code=c1&state=s1', {
        cookie: stateCookie('s1', '/'),
      }),
    );

    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/login?error=AUTH_REDIRECT_URI_NOT_ALLOWED`,
    );
  });
});

describe('POST /auth/refresh', () => {
  it('리프레시 쿠키로 재발급해 새 리프레시는 쿠키로, 액세스만 본문으로 준다', async () => {
    fetchMock.mockResolvedValueOnce(respond(200, { data: TOKENS }));

    const response = await refresh(
      request('/auth/refresh', {
        method: 'POST',
        cookie: 'checkout_refresh=old',
        origin: ORIGIN,
      }),
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.test/api/v1/auth/reissue',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ refreshToken: 'old' }),
      }),
    );
    expect(await response.json()).toEqual({
      data: { accessToken: 'access-1' },
    });
    const refreshCookie = refreshCookieOf(response);
    expect(refreshCookie.value).toBe('refresh-1');
    expect(refreshCookie.attributes).toEqual(
      expect.arrayContaining(['Path=/auth', 'HttpOnly']),
    );
    expect(sessionCookieOf(response).value).toBe('1');
  });

  it('리프레시 쿠키가 없으면 서버에 묻지 않고 401 이고, 남은 로그인됨 표시도 지운다', async () => {
    const response = await refresh(
      request('/auth/refresh', {
        method: 'POST',
        cookie: 'checkout_session=1',
        origin: ORIGIN,
      }),
    );

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sessionCookieOf(response)).toMatchObject({
      value: '',
      attributes: expect.arrayContaining(['Max-Age=0', 'Path=/']),
    });
  });

  it('서버가 쓸 수 없는 토큰이라고 하면 401 을 넘기고 쿠키를 지운다', async () => {
    fetchMock.mockResolvedValueOnce(
      respond(401, { code: 'AUTH_INVALID_REFRESH_TOKEN', message: '만료' }),
    );

    const response = await refresh(
      request('/auth/refresh', {
        method: 'POST',
        cookie: 'checkout_refresh=old',
        origin: ORIGIN,
      }),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      code: 'AUTH_INVALID_REFRESH_TOKEN',
      message: '만료',
    });
    expect(refreshCookieOf(response)).toMatchObject({
      value: '',
      attributes: expect.arrayContaining(['Max-Age=0', 'Path=/auth']),
    });
    expect(sessionCookieOf(response)).toMatchObject({
      value: '',
      attributes: expect.arrayContaining(['Max-Age=0', 'Path=/']),
    });
  });

  it('서버에 닿지 못하면 502 이고 쿠키는 그대로 둔다 — 로그아웃이 아니다', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const response = await refresh(
      request('/auth/refresh', {
        method: 'POST',
        cookie: 'checkout_refresh=old',
        origin: ORIGIN,
      }),
    );

    expect(response.status).toBe(502);
    expect(setCookieOf(response)).toBe('');
  });

  it('다른 출처에서 온 요청은 403', async () => {
    const response = await refresh(
      request('/auth/refresh', {
        method: 'POST',
        cookie: 'checkout_refresh=old',
        origin: 'https://evil.com',
      }),
    );

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('POST /auth/logout', () => {
  it('서버에 이 기기의 토큰을 지우게 하고 쿠키를 지운다', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    const response = await logout(
      request('/auth/logout', {
        method: 'POST',
        cookie: 'checkout_refresh=old',
        origin: ORIGIN,
      }),
    );

    expect(response.status).toBe(204);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.test/api/v1/auth/logout',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ refreshToken: 'old' }),
      }),
    );
    expect(refreshCookieOf(response)).toMatchObject({
      value: '',
      attributes: expect.arrayContaining(['Max-Age=0', 'Path=/auth']),
    });
    expect(sessionCookieOf(response)).toMatchObject({
      value: '',
      attributes: expect.arrayContaining(['Max-Age=0', 'Path=/']),
    });
  });

  it('서버에 닿지 못해도 쿠키는 지우고, 실패는 알린다', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const response = await logout(
      request('/auth/logout', {
        method: 'POST',
        cookie: 'checkout_refresh=old',
        origin: ORIGIN,
      }),
    );

    expect(response.status).toBe(502);
    expect(refreshCookieOf(response)).toMatchObject({
      value: '',
      attributes: expect.arrayContaining(['Max-Age=0', 'Path=/auth']),
    });
    expect(sessionCookieOf(response)).toMatchObject({
      value: '',
      attributes: expect.arrayContaining(['Max-Age=0', 'Path=/']),
    });
  });
});
