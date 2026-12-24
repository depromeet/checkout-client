import { cookies } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';

import { z } from 'zod';

import { WEB_REFRESH_COOKIE } from '@checkout/shared';

import { APPLE_USER_NAME_MAX_LENGTH } from '@/features/auth/utils';
import { AUTH_ROUTES } from '@/lib/api/session-routes';

// 인증 라우트(BFF)가 심는 쿠키 — 결정 기록 0011.
// 모두 httpOnly 라 스크립트가 못 읽는다. 로컬(http)에서는 Secure 를 붙이면 브라우저가 받지 않아 https 일 때만 붙인다.

/** 리프레시 토큰. `/auth/*` 요청에만 실린다. 앱 셸도 웹뷰에서 읽어 이름 · 경로를 공용에 둔다(결정 기록 0025) */
const REFRESH_COOKIE = WEB_REFRESH_COOKIE.name;
const REFRESH_COOKIE_PATH = WEB_REFRESH_COOKIE.path;

/**
 * 로그인됨 표시 — 토큰이 아니라 "리프레시 쿠키가 있다"는 표시만 담는다. 모든 경로에 실려
 * Next 서버(proxy)가 화면을 그리기 전에 로그인 여부로 가른다(낙관적 확인). 리프레시 쿠키와 같이 심고 같이 지운다.
 * 실제로 쓸 수 있는 세션인지는 API 요청의 401 → 재발급이 마지막에 가린다.
 */
const SESSION_COOKIE = 'checkout_session';
const SESSION_COOKIE_VALUE = '1';

/** 소셜 로그인 인가 요청의 state 와 로그인 뒤 갈 곳. 그 제공자의 콜백에서만 읽고 바로 지운다 */
const OAUTH_STATE_COOKIE = 'checkout_oauth_state';
/** 제공자 화면에서 로그인을 마칠 때까지 기다리는 시간(초) */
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

/**
 * state 쿠키가 실리는 경로 — 제공자가 인가 코드를 돌려보내는 콜백. 쿠키를 그 콜백에만 실어 다른 요청에 state 가 따라가지 않게 한다.
 * 제공자가 늘면 그 콜백을 이 유니온에 더한다(#361)
 */
export type OAuthCallbackPath =
  typeof AUTH_ROUTES.kakaoCallback | typeof AUTH_ROUTES.appleCallback;

/**
 * 콜백으로 돌아오는 요청에 state 쿠키가 실리게 하는 SameSite.
 * 카카오는 다른 사이트에서 온 GET 이동이라 Lax 로 실린다. 애플은 다른 사이트에서 온 POST(`form_post`)라 Lax 쿠키가 실리지 않아 None 이어야 한다.
 */
const OAUTH_STATE_SAME_SITE: Record<OAuthCallbackPath, 'lax' | 'none'> = {
  [AUTH_ROUTES.kakaoCallback]: 'lax',
  [AUTH_ROUTES.appleCallback]: 'none',
};

/** 브라우저는 SameSite=None 쿠키를 Secure 없이는 받지 않는다 — None 이면 http 에서도 Secure 를 붙인다 */
function isOAuthStateSecure(
  request: NextRequest,
  callbackPath: OAuthCallbackPath,
) {
  return OAUTH_STATE_SAME_SITE[callbackPath] === 'none' || isSecure(request);
}

export function setOAuthStateCookie(
  request: NextRequest,
  response: NextResponse,
  value: OAuthState,
  callbackPath: OAuthCallbackPath,
) {
  response.cookies.set(OAUTH_STATE_COOKIE, JSON.stringify(value), {
    httpOnly: true,
    secure: isOAuthStateSecure(request, callbackPath),
    sameSite: OAUTH_STATE_SAME_SITE[callbackPath],
    path: callbackPath,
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

/** 심을 때와 같은 경로로 지워야 브라우저가 같은 쿠키로 본다 */
export function clearOAuthStateCookie(
  request: NextRequest,
  response: NextResponse,
  callbackPath: OAuthCallbackPath,
) {
  response.cookies.set(OAUTH_STATE_COOKIE, '', {
    httpOnly: true,
    secure: isOAuthStateSecure(request, callbackPath),
    sameSite: OAUTH_STATE_SAME_SITE[callbackPath],
    path: callbackPath,
    maxAge: 0,
  });
}

/**
 * 첫 애플 로그인이 실패했을 때 보관하는 이름. 애플은 이름을 첫 로그인 때만 주고, 그 로그인이 실패해도 다시 주지 않는다(스펙 A-10).
 * 애플 콜백에서만 읽고, 로그인에 성공하면 지운다 — 남으면 같은 브라우저에서 다른 애플 계정으로 가입할 때 앞사람 이름이 들어간다.
 */
const APPLE_NAME_COOKIE = 'checkout_apple_name';
/** 실패한 뒤 다시 로그인할 때까지 이름을 보관하는 시간(초) — 하루 */
const APPLE_NAME_MAX_AGE_SECONDS = 24 * 60 * 60;

/** 애플 콜백은 다른 사이트에서 온 POST 라 None 이어야 실린다. None 은 Secure 가 있어야 브라우저가 받는다 */
const APPLE_NAME_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none',
  path: AUTH_ROUTES.appleCallback,
} as const;

const appleNameSchema = z.string().min(1).max(APPLE_USER_NAME_MAX_LENGTH);

export function setAppleNameCookie(response: NextResponse, name: string) {
  response.cookies.set(APPLE_NAME_COOKIE, name, {
    ...APPLE_NAME_COOKIE_OPTIONS,
    maxAge: APPLE_NAME_MAX_AGE_SECONDS,
  });
}

/** 없거나 서버가 받지 않는 길이면 null */
export function readAppleNameCookie(request: NextRequest): string | null {
  const cookie = request.cookies.get(APPLE_NAME_COOKIE);
  if (cookie === undefined) return null;
  const parsed = appleNameSchema.safeParse(cookie.value);
  return parsed.success ? parsed.data : null;
}

export function clearAppleNameCookie(response: NextResponse) {
  response.cookies.set(APPLE_NAME_COOKIE, '', {
    ...APPLE_NAME_COOKIE_OPTIONS,
    maxAge: 0,
  });
}
