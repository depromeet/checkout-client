import type { NextRequest, NextResponse } from 'next/server';

import { z } from 'zod';

import { AUTH_BASE_PATH, AUTH_ROUTES } from '@/lib/api/session-routes';

// 인증 라우트(BFF)가 심는 쿠키 — 결정 기록 0011.
// 모두 httpOnly 라 스크립트가 못 읽는다. 로컬(http)에서는 Secure 를 붙이면 브라우저가 받지 않아 https 일 때만 붙인다.

/** 리프레시 토큰. `/auth/*` 요청에만 실린다 */
const REFRESH_COOKIE = 'checkout_refresh';
const REFRESH_COOKIE_PATH = AUTH_BASE_PATH;

/** 카카오 인가 요청의 state 와 로그인 뒤 갈 곳. 콜백에서만 읽고 바로 지운다 */
const OAUTH_STATE_COOKIE = 'checkout_oauth_state';
/** 카카오 화면에서 로그인을 마칠 때까지 기다리는 시간(초) */
const OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60;

function isSecure(request: NextRequest) {
  return request.nextUrl.protocol === 'https:';
}

export function readRefreshCookie(request: NextRequest): string | null {
  const cookie = request.cookies.get(REFRESH_COOKIE);
  return cookie === undefined ? null : cookie.value;
}

/** 서버가 준 만료 시각에 맞춰 쿠키도 끝난다 — 서버 값이 바뀌어도 웹은 고칠 것이 없다 */
export function setRefreshCookie(
  request: NextRequest,
  response: NextResponse,
  refreshToken: string,
  expiresAt: string,
) {
  response.cookies.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isSecure(request),
    sameSite: 'lax',
    path: REFRESH_COOKIE_PATH,
    expires: new Date(expiresAt),
  });
}

export function clearRefreshCookie(
  request: NextRequest,
  response: NextResponse,
) {
  response.cookies.set(REFRESH_COOKIE, '', {
    httpOnly: true,
    secure: isSecure(request),
    sameSite: 'lax',
    path: REFRESH_COOKIE_PATH,
    maxAge: 0,
  });
}

const oauthStateSchema = z.object({
  state: z.string().min(1),
  next: z.string(),
});

export type OAuthState = z.infer<typeof oauthStateSchema>;

export function setOAuthStateCookie(
  request: NextRequest,
  response: NextResponse,
  value: OAuthState,
) {
  response.cookies.set(OAUTH_STATE_COOKIE, JSON.stringify(value), {
    httpOnly: true,
    secure: isSecure(request),
    // 카카오에서 돌아오는 이동(다른 사이트에서 온 GET)에도 실려야 해서 Lax
    sameSite: 'lax',
    path: AUTH_ROUTES.kakaoCallback,
    maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
  });
}

/** 없거나 모양이 다르면 null — 콜백은 로그인 실패로 처리한다 */
export function readOAuthStateCookie(request: NextRequest): OAuthState | null {
  const cookie = request.cookies.get(OAUTH_STATE_COOKIE);
  if (cookie === undefined) return null;
  try {
    const parsed = oauthStateSchema.safeParse(JSON.parse(cookie.value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function clearOAuthStateCookie(
  request: NextRequest,
  response: NextResponse,
) {
  response.cookies.set(OAUTH_STATE_COOKIE, '', {
    httpOnly: true,
    secure: isSecure(request),
    sameSite: 'lax',
    path: AUTH_ROUTES.kakaoCallback,
    maxAge: 0,
  });
}
