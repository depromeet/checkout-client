// @vitest-environment node
// 잡으려는 실패: state 가 다른 콜백의 코드를 서버에 보냄(로그인 CSRF), 리프레시 쿠키가 httpOnly · Path=/auth 가 아님,
// 쓸 수 없는 리프레시 쿠키가 남음, 다른 출처의 POST 로 재발급 · 로그아웃이 됨, 카카오 인가 주소의 값이 틀림,
// 로그인됨 표시 쿠키가 리프레시 쿠키와 같이 심기거나 지워지지 않아 proxy 가 로그인 여부를 잘못 가름,
// 카카오 JavaScript 키가 없는 배포에서 카카오톡 로그인 시작이 던져 서버 오류가 남거나 쓰이지 않을 state 쿠키를 심음,
// 다른 출처의 POST 가 카카오톡 로그인 state 를 덮어씀,
// 애플 state 쿠키가 Lax 라 애플의 폼 POST 에 실리지 않음, 애플 콜백이 폼을 다음 주소에 다시 POST 하게 함(303 아님),
// 애플이 첫 로그인 때만 주는 이름을 서버에 안 넘김, 첫 로그인이 실패하면 그 이름을 잃어 다시 로그인해도 닉네임이 "회원"이 됨,
// 애플 로그인의 연결 실패에 "카카오에 연결하지 못했어요"가 뜸,
// 로그인에 성공한 뒤에도 이름이 남아 다른 애플 계정에 들어감, 우리가 시작하지 않은 콜백의 이름을 보관함
import { NextRequest } from 'next/server';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POST as appleCallback } from '@/app/auth/apple/callback/route';
import { GET as appleLogin } from '@/app/auth/apple/login/route';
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

/** 애플이 콜백으로 보내는 폼 POST — 출처는 애플 사이트다 */
function appleForm(fields: Record<string, string>, cookie?: string) {
  const headers = new Headers({
    'content-type': 'application/x-www-form-urlencoded',
    origin: 'https://appleid.apple.com',
  });
  if (cookie !== undefined) headers.set('cookie', cookie);
  return new NextRequest(`${ORIGIN}/auth/apple/callback`, {
    method: 'POST',
    headers,
    body: new URLSearchParams(fields).toString(),
  });
}

function stateCookie(state: string, next: string) {
  return `checkout_oauth_state=${encodeURIComponent(JSON.stringify({ state, next }))}`;
}

/** 애플이 첫 로그인 때 콜백 폼의 `user` 칸에 싣는 값 */
const APPLE_USER = JSON.stringify({
  name: { firstName: '나현', lastName: '김' },
  email: 'x@privaterelay.appleid.com',
});

function nameCookie(name: string) {
  return `checkout_apple_name=${encodeURIComponent(name)}`;
}

/** 이름을 실어 서버에 보내는 애플 로그인 요청 */
function appleLoginRequest(code: string, name: string) {
  return expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({
      code,
      redirectUri: `${ORIGIN}/auth/apple/callback`,
      name,
    }),
  });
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
  vi.stubEnv('APPLE_CLIENT_ID', 'apple.services.id');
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
    // 카카오 콜백에만 실린다 — 다른 요청에 state 가 따라가지 않는다
    expect(saved.path).toBe('/auth/kakao/callback');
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
    // 다 쓴 state 쿠키는 심을 때와 같은 경로로 지운다 — 경로가 다르면 브라우저가 다른 쿠키로 보고 남겨 둔다
    expect(cookieOf(response, 'checkout_oauth_state')).toEqual({
      value: '',
      attributes: expect.arrayContaining([
        'Path=/auth/kakao/callback',
        'Max-Age=0',
      ]),
    });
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

describe('GET /auth/apple/login', () => {
  it('애플 인가 화면으로 보내고, 같은 state 와 돌아갈 곳을 쿠키에 남긴다', () => {
    const response = appleLogin(request('/auth/apple/login?next=/items'));

    const location = new URL(response.headers.get('location') ?? '');
    expect(location.origin + location.pathname).toBe(
      'https://appleid.apple.com/auth/authorize',
    );
    expect(location.searchParams.get('client_id')).toBe('apple.services.id');
    expect(location.searchParams.get('redirect_uri')).toBe(
      `${ORIGIN}/auth/apple/callback`,
    );
    expect(location.searchParams.get('response_type')).toBe('code');
    expect(location.searchParams.get('response_mode')).toBe('form_post');
    expect(location.searchParams.get('scope')).toBe('name email');
    // 애플 문서대로 scope 의 빈칸은 %20 으로 쓴다
    expect(location.search).toContain('scope=name%20email');

    const state = location.searchParams.get('state') ?? '';
    const saved = response.cookies.get('checkout_oauth_state');
    if (saved === undefined) throw new Error('state 쿠키를 심지 않았다');
    expect(JSON.parse(saved.value)).toEqual({ state, next: '/items' });
    // 애플은 다른 사이트에서 폼 POST 로 돌아온다 — Lax 쿠키는 실리지 않아 None + Secure 여야 한다
    expect(cookieOf(response, 'checkout_oauth_state').attributes).toEqual(
      expect.arrayContaining([
        'Path=/auth/apple/callback',
        'HttpOnly',
        'Secure',
        'SameSite=none',
      ]),
    );
  });
});

describe('POST /auth/apple/callback', () => {
  it('state 가 같으면 서버에 로그인하고, 쿠키를 심고 돌아갈 곳으로 GET 이동시킨다', async () => {
    fetchMock.mockResolvedValueOnce(respond(200, { data: LOGIN }));

    const response = await appleCallback(
      appleForm({ code: 'c1', state: 's1' }, stateCookie('s1', '/items')),
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.test/api/v1/auth/apple/login',
      expect.objectContaining({
        method: 'POST',
        // 애플 인가 요청에 보낸 것과 같은 콜백 주소를 같이 보낸다. 이름이 없으면(두 번째 로그인부터) 칸을 뺀다
        body: JSON.stringify({
          code: 'c1',
          redirectUri: `${ORIGIN}/auth/apple/callback`,
        }),
      }),
    );
    // 303 이 아니면 브라우저가 애플의 폼을 다음 주소에 다시 POST 한다
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(`${ORIGIN}/items`);
    expect(refreshCookieOf(response).attributes).toEqual(
      expect.arrayContaining(['Path=/auth', 'HttpOnly', 'Secure']),
    );
    expect(refreshCookieOf(response).value).toBe('refresh-1');
    expect(sessionCookieOf(response).value).toBe('1');
    expect(setCookieOf(response)).not.toContain('access-1');
    // 다 쓴 state 쿠키는 심을 때와 같은 경로로 지운다
    expect(cookieOf(response, 'checkout_oauth_state')).toEqual({
      value: '',
      attributes: expect.arrayContaining([
        'Path=/auth/apple/callback',
        'Max-Age=0',
      ]),
    });
  });

  it('첫 로그인이면 애플이 준 이름을 한 줄로 합쳐 서버에 넘긴다', async () => {
    fetchMock.mockResolvedValueOnce(
      respond(200, { data: { ...LOGIN, termsAgreementRequired: true } }),
    );

    const response = await appleCallback(
      appleForm(
        {
          code: 'c1',
          state: 's1',
          user: APPLE_USER,
        },
        stateCookie('s1', '/items'),
      ),
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      expect.objectContaining({
        body: JSON.stringify({
          code: 'c1',
          redirectUri: `${ORIGIN}/auth/apple/callback`,
          name: '김나현',
        }),
      }),
    );
    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/signup/consent?next=%2Fitems`,
    );
  });

  it('첫 로그인이 실패하면 이름을 콜백에만 실리는 쿠키에 보관한다', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const response = await appleCallback(
      appleForm(
        { code: 'c1', state: 's1', user: APPLE_USER },
        stateCookie('s1', '/'),
      ),
    );

    const saved = cookieOf(response, 'checkout_apple_name');
    expect(decodeURIComponent(saved.value)).toBe('김나현');
    // 다음 콜백도 애플 사이트에서 온 POST 다 — None + Secure 가 아니면 실리지 않는다
    expect(saved.attributes).toEqual(
      expect.arrayContaining([
        'Path=/auth/apple/callback',
        'HttpOnly',
        'Secure',
        'SameSite=none',
      ]),
    );
  });

  it('콜백에 이름이 없으면 보관한 이름을 서버에 넘기고, 성공하면 지운다', async () => {
    fetchMock.mockResolvedValueOnce(respond(200, { data: LOGIN }));

    const response = await appleCallback(
      appleForm(
        { code: 'c2', state: 's2' },
        `${stateCookie('s2', '/')}; ${nameCookie('김나현')}`,
      ),
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      appleLoginRequest('c2', '김나현'),
    );
    expect(cookieOf(response, 'checkout_apple_name')).toEqual({
      value: '',
      attributes: expect.arrayContaining([
        'Path=/auth/apple/callback',
        'Max-Age=0',
      ]),
    });
  });

  it('콜백에 이름이 있으면 보관한 이름보다 먼저 쓴다', async () => {
    fetchMock.mockResolvedValueOnce(respond(200, { data: LOGIN }));

    await appleCallback(
      appleForm(
        { code: 'c1', state: 's1', user: APPLE_USER },
        `${stateCookie('s1', '/')}; ${nameCookie('Jane Doe')}`,
      ),
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      appleLoginRequest('c1', '김나현'),
    );
  });

  it('보관한 이름으로도 로그인에 실패하면 이름을 지우지 않는다', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    const response = await appleCallback(
      appleForm(
        { code: 'c2', state: 's2' },
        `${stateCookie('s2', '/')}; ${nameCookie('김나현')}`,
      ),
    );

    expect(setCookieOf(response)).not.toContain('checkout_apple_name=');
  });

  it('state 가 다른 콜백의 이름은 보관하지 않는다', async () => {
    const response = await appleCallback(
      appleForm(
        { code: 'c1', state: 'other', user: APPLE_USER },
        stateCookie('s1', '/'),
      ),
    );

    expect(setCookieOf(response)).not.toContain('checkout_apple_name=');
  });

  it('state 가 다르면 서버에 코드를 보내지 않고 로그인 실패로 돌려보낸다', async () => {
    const response = await appleCallback(
      appleForm({ code: 'c1', state: 'other' }, stateCookie('s1', '/items')),
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/login?error=AUTH_INVALID_OAUTH_CODE&next=%2Fitems`,
    );
  });

  it('state 쿠키가 없으면(만료 · 다른 브라우저) 로그인 실패로 돌려보낸다', async () => {
    const response = await appleCallback(
      appleForm({ code: 'c1', state: 's1' }),
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/login?error=AUTH_INVALID_OAUTH_CODE`,
    );
  });

  it('사용자가 애플 화면에서 취소하면 실패 문구 없이 로그인 화면으로 돌아간다', async () => {
    const response = await appleCallback(
      appleForm(
        { error: 'user_cancelled_authorize', state: 's1' },
        stateCookie('s1', '/items'),
      ),
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/login?next=%2Fitems`,
    );
  });

  it('서버가 인가 코드를 거절하면 서버 코드를 싣고 세션 쿠키를 심지 않는다', async () => {
    fetchMock.mockResolvedValueOnce(
      respond(400, { code: 'AUTH_REDIRECT_URI_NOT_ALLOWED', message: 'x' }),
    );

    const response = await appleCallback(
      appleForm({ code: 'c1', state: 's1' }, stateCookie('s1', '/')),
    );

    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/login?error=AUTH_REDIRECT_URI_NOT_ALLOWED`,
    );
    expect(setCookieOf(response)).not.toContain('checkout_refresh=');
  });

  it('서버에 닿지 못하거나 서버가 애플에 닿지 못하면 애플 문구의 코드를 싣는다', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(
        respond(503, { code: 'AUTH_OAUTH_UNAVAILABLE', message: 'x' }),
      );

    const unreachable = await appleCallback(
      appleForm({ code: 'c1', state: 's1' }, stateCookie('s1', '/')),
    );
    const appleDown = await appleCallback(
      appleForm({ code: 'c1', state: 's1' }, stateCookie('s1', '/')),
    );

    for (const response of [unreachable, appleDown])
      expect(response.headers.get('location')).toBe(
        `${ORIGIN}/login?error=APPLE_UNAVAILABLE`,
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
