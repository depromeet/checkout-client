import { cookies } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';

import { z } from 'zod';

import { AUTH_BASE_PATH, AUTH_ROUTES } from '@/lib/api/session-routes';

// 인증 라우트(BFF)가 심는 쿠키 — 결정 기록 0011.
// 모두 httpOnly 라 스크립트가 못 읽는다. 로컬(http)에서는 Secure 를 붙이면 브라우저가 받지 않아 https 일 때만 붙인다.

/** 리프레시 토큰. `/auth/*` 요청에만 실린다 */
const REFRESH_COOKIE = 'checkout_refresh';
const REFRESH_COOKIE_PATH = AUTH_BASE_PATH;

/**
 * 로그인됨 표시 — 토큰이 아니라 "리프레시 쿠키가 있다"는 표시만 담는다. 모든 경로에 실려
 * Next 서버(proxy)가 화면을 그리기 전에 로그인 여부로 가른다(낙관적 확인). 리프레시 쿠키와 같이 심고 같이 지운다.
 * 실제로 쓸 수 있는 세션인지는 API 요청의 401 → 재발급이 마지막에 가린다.
 */
const SESSION_COOKIE = 'checkout_session';
const SESSION_COOKIE_VALUE = '1';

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

/**
 * 서버 화면이 읽는다 — 로그인됨 표시가 있나(404 화면의 하단 탭, #232).
 * 표시는 세션이 끝나도 남을 수 있어 회원인지까지는 보장하지 않는다 — 탭을 누르면 proxy · 화면 입구가 다시 가른다
 */
export async function hasSessionCookieNow(): Promise<boolean> {
  return (await cookies()).get(SESSION_COOKIE) !== undefined;
}

/** proxy 가 읽는다 — 로그인됨 표시가 있나 */
export function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies.get(SESSION_COOKIE) !== undefined;
}

/**
 * 리프레시 쿠키와 로그인됨 표시를 같이 심는다.
 * 서버가 준 만료 시각에 맞춰 둘 다 끝난다 — 서버 값이 바뀌어도 웹은 고칠 것이 없다
 */
export function setSessionCookies(
  request: NextRequest,
  response: NextResponse,
  refreshToken: string,
  expiresAt: string,
) {
  const expires = new Date(expiresAt);
  response.cookies.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isSecure(request),
    sameSite: 'lax',
    path: REFRESH_COOKIE_PATH,
    expires,
  });
  response.cookies.set(SESSION_COOKIE, SESSION_COOKIE_VALUE, {
    httpOnly: true,
    secure: isSecure(request),
    sameSite: 'lax',
    path: '/',
    expires,
  });
}

/** 로그아웃 · 재발급 실패(쓸 수 없는 리프레시) 때 둘 다 지운다 */
export function clearSessionCookies(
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
  response.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: isSecure(request),
    sameSite: 'lax',
    path: '/',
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
