import type { CSSProperties } from 'react';

import {
  LOGIN_INTRO_SCENE,
  type LoginIntroFit,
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

/**
 * 로그인 실패 토스트 문구. 서버 `AuthError` 문구(합쇼체)를 그대로 쓰지 않고 UX 라이팅 가이드(스펙 `ux-writing/UX_WRITING_GUIDE.md`)에 맞춰
 * 해요체로, 확인된 원인만, 다시 하면 풀릴 때만 재시도를 안내한다(#271 — 시안 · PRD 에 로그인 오류 상태가 없어 사용자 결정)
 */
export const LOGIN_ERROR_MESSAGES: Record<LoginErrorCode, string> = {
  AUTH_INVALID_OAUTH_CODE: '로그인하지 못했어요. 다시 로그인해 주세요.',
  AUTH_REDIRECT_URI_NOT_ALLOWED: '로그인하지 못했어요.',
  AUTH_OAUTH_UNAVAILABLE:
    '카카오에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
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

/** 로그인 실패 안내를 띄운 뒤 남길 로그인 화면 주소 — `error` 만 빼고 `next` 같은 나머지는 그대로 둔다 */
export function withoutLoginErrorPath(search: URLSearchParams): string {
  const params = new URLSearchParams(search);
  params.delete('error');
  const query = params.toString();
  return query === '' ? ROUTES.login : `${ROUTES.login}?${query}`;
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

/** 진입 모션 장면 — 폭은 시안 393 까지 늘고, 높이는 Figma 그래픽 묶음 비율(393:309)로 따라간다 */
export const LOGIN_INTRO_SCENE_STYLE: CSSProperties = {
  maxWidth: `${LOGIN_INTRO_SCENE.width}px`,
  aspectRatio: `${LOGIN_INTRO_SCENE.width} / ${LOGIN_INTRO_SCENE.height}`,
};

/**
 * 모션 HTML 좌표(1x)를 맞춤(`fit`)으로 Figma 정지 화면 자리로 옮긴 뒤 장면 크기의 비율로 바꿔 부품 자리와 시작 시간을 준다.
 * 비율로 두면 장면이 393 보다 좁아져도 그래픽이 같은 모양으로 줄어든다.
 */
export function toLoginIntroStyle(
  { box, delay }: LoginIntroPart,
  { scale, from, to }: LoginIntroFit,
): CSSProperties {
  const x = to.x + (box.x - from.x) * scale;
  const y = to.y + (box.y - from.y) * scale;
  return {
    left: percent(x, LOGIN_INTRO_SCENE.width),
    top: percent(y - LOGIN_INTRO_SCENE.top, LOGIN_INTRO_SCENE.height),
    width: percent(box.w * scale, LOGIN_INTRO_SCENE.width),
    height: percent(box.h * scale, LOGIN_INTRO_SCENE.height),
    animationDelay: `${delay}s`,
  };
}
