import type { CSSProperties } from 'react';

import {
  LOGIN_INTRO_SCENE,
  type LoginIntroPart,
} from '@/features/auth/login-intro';
import { ApiError } from '@/lib/api/api-error';
import {
  AUTH_ROUTES,
  toSafeNextPath,
  withNextPath,
} from '@/lib/api/session-routes';
import { ROUTES } from '@/lib/routes';

/**
 * 로그인이 실패해 로그인 화면으로 돌아올 때 `?error=` 에 싣는 값. 서버 `AuthError` 의 코드를 그대로 쓴다.
 * - `AUTH_INVALID_OAUTH_CODE`: 인가 코드를 쓸 수 없다(서버 판단), state 가 다르거나 카카오가 코드를 안 줬다(웹 판단)
 * - `AUTH_REDIRECT_URI_NOT_ALLOWED`: 지금 웹 주소의 콜백이 서버 허용 목록에 없다(허용 목록에 없는 포트 · 미리보기 주소)
 * - `AUTH_OAUTH_UNAVAILABLE`: 서버 · 카카오에 닿지 못했다
 */
export const LOGIN_ERROR_CODES = [
  'AUTH_INVALID_OAUTH_CODE',
  'AUTH_REDIRECT_URI_NOT_ALLOWED',
  'AUTH_OAUTH_UNAVAILABLE',
] as const;

export type LoginErrorCode = (typeof LOGIN_ERROR_CODES)[number];

/** 화면 문구는 서버 `AuthError` 의 메시지를 그대로 쓴다 */
export const LOGIN_ERROR_MESSAGES: Record<LoginErrorCode, string> = {
  AUTH_INVALID_OAUTH_CODE:
    '로그인 정보가 올바르지 않습니다. 다시 로그인해 주세요.',
  AUTH_REDIRECT_URI_NOT_ALLOWED: '허용하지 않은 로그인 주소입니다.',
  AUTH_OAUTH_UNAVAILABLE:
    '로그인 서비스에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
};

export function toLoginErrorCode(value: string | null): LoginErrorCode | null {
  return LOGIN_ERROR_CODES.find((code) => code === value) ?? null;
}

/** 서버 로그인 API 의 실패를 로그인 화면에 보일 코드로. 응답을 못 받았거나 서버가 잘못됐으면 "연결 못 함" */
export function loginErrorCodeOf(error: unknown): LoginErrorCode {
  if (error instanceof ApiError && error.kind === 'http') {
    const code = toLoginErrorCode(error.code);
    if (code !== null) return code;
    if (error.status !== null && error.status < 500)
      return 'AUTH_INVALID_OAUTH_CODE';
  }
  return 'AUTH_OAUTH_UNAVAILABLE';
}

/** 로그인 실패로 돌아갈 로그인 화면 주소. 다시 로그인하면 원래 가려던 곳(`next`)으로 간다 */
export function toLoginErrorPath(code: LoginErrorCode, next: string): string {
  const params = new URLSearchParams({ error: code });
  const safeNext = toSafeNextPath(next);
  if (safeNext !== ROUTES.home) params.set('next', safeNext);
  return `${ROUTES.login}?${params.toString()}`;
}

/**
 * 카카오가 인가 코드를 돌려보낼 주소 — 지금 열린 웹 주소의 콜백.
 * 카카오 인가 요청과 서버 로그인 요청(`redirectUri`)에 같은 값을 보낸다 — 서버는 글자 그대로 같아야 받는다.
 */
export function toKakaoRedirectUri(origin: string): string {
  return new URL(AUTH_ROUTES.kakaoCallback, origin).toString();
}

const KAKAO_AUTHORIZE_URL = 'https://kauth.kakao.com/oauth/authorize';

/** 카카오 인가 화면 주소 — https://developers.kakao.com/docs/latest/ko/kakaologin/rest-api#request-code */
interface KakaoAuthorizeParams {
  /** 카카오 REST API 키 */
  clientId: string;
  redirectUri: string;
  state: string;
}

export function buildKakaoAuthorizeUrl({
  clientId,
  redirectUri,
  state,
}: KakaoAuthorizeParams): string {
  const url = new URL(KAKAO_AUTHORIZE_URL);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    state,
  }).toString();
  return url.toString();
}

/** 카카오 로그인을 시작하는 주소 — 로그인 화면의 버튼이 연다 */
export function toKakaoLoginPath(next: string): string {
  return withNextPath(AUTH_ROUTES.kakaoLogin, next);
}

const percent = (value: number, total: number) => `${(value / total) * 100}%`;

/** 진입 모션 장면 — 폭은 시안 393 까지 늘고, 높이는 그래픽 띠 비율(393:394)로 따라간다 */
export const LOGIN_INTRO_SCENE_STYLE: CSSProperties = {
  maxWidth: `${LOGIN_INTRO_SCENE.width}px`,
  aspectRatio: `${LOGIN_INTRO_SCENE.width} / ${LOGIN_INTRO_SCENE.height}`,
};

/** 그래픽을 0.9배로 줄이는 기준점 — 시안의 (197, 388) 을 장면 비율로 */
export const LOGIN_INTRO_ORIGIN_STYLE: CSSProperties = {
  transformOrigin: `${percent(LOGIN_INTRO_SCENE.originX, LOGIN_INTRO_SCENE.width)} ${percent(LOGIN_INTRO_SCENE.originY - LOGIN_INTRO_SCENE.top, LOGIN_INTRO_SCENE.height)}`,
};

/**
 * 시안 좌표(1x)를 장면 크기의 비율로 바꿔 부품 자리와 시작 시간을 준다.
 * 비율로 두면 장면이 393 보다 좁아져도 그래픽이 같은 모양으로 줄어든다.
 */
export function toLoginIntroStyle({
  box,
  delay,
}: LoginIntroPart): CSSProperties {
  return {
    left: percent(box.x, LOGIN_INTRO_SCENE.width),
    top: percent(box.y - LOGIN_INTRO_SCENE.top, LOGIN_INTRO_SCENE.height),
    width: percent(box.w, LOGIN_INTRO_SCENE.width),
    height: percent(box.h, LOGIN_INTRO_SCENE.height),
    animationDelay: `${delay}s`,
  };
}
