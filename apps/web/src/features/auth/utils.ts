import type { CSSProperties } from 'react';

import { z } from 'zod';

import { isAppVersionAtLeast, readAppVersion } from '@checkout/shared';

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
 * 로그인이 실패해 로그인 화면으로 돌아올 때 `?error=` 에 싣는 값. `APPLE_UNAVAILABLE` 말고는 서버 `AuthError` 의 코드를 그대로 쓴다.
 * - `AUTH_INVALID_OAUTH_CODE`: 인가 코드를 쓸 수 없다(서버 판단), state 가 다르거나 카카오가 코드를 안 줬다(웹 판단)
 * - `AUTH_REDIRECT_URI_NOT_ALLOWED`: 지금 웹 주소의 콜백이 서버 허용 목록에 없다(허용 목록에 없는 포트 · 미리보기 주소)
 * - `AUTH_OAUTH_UNAVAILABLE`: 카카오로 로그인하다 서버 · 카카오에 닿지 못했다
 * - `APPLE_UNAVAILABLE`: 애플로 로그인하다 서버 · 애플에 닿지 못했다. 서버 코드는 카카오와 같아 어느 로그인이었는지는 웹이 가른다
 */
export const LOGIN_ERROR_CODES = [
  'AUTH_INVALID_OAUTH_CODE',
  'AUTH_REDIRECT_URI_NOT_ALLOWED',
  'AUTH_OAUTH_UNAVAILABLE',
  'APPLE_UNAVAILABLE',
] as const;

export type LoginErrorCode = (typeof LOGIN_ERROR_CODES)[number];

/**
 * 로그인 실패 토스트 문구. 서버 `AuthError` 문구(합쇼체)를 그대로 쓰지 않고 UX 라이팅 가이드(스펙 `ux-writing/UX_WRITING_GUIDE.md`)에 맞춰
 * 해요체로, 확인된 원인만, 다시 하면 풀릴 때만 재시도를 안내한다(#271 — 시안 · PRD 에 로그인 오류 상태가 없어 사용자 결정).
 * 애플 문구는 시안 `5847:13629`
 */
export const LOGIN_ERROR_MESSAGES: Record<LoginErrorCode, string> = {
  AUTH_INVALID_OAUTH_CODE: '로그인하지 못했어요. 다시 로그인해 주세요.',
  AUTH_REDIRECT_URI_NOT_ALLOWED: '로그인하지 못했어요.',
  AUTH_OAUTH_UNAVAILABLE:
    '카카오에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
  APPLE_UNAVAILABLE: '애플에 연결하지 못했어요.\n잠시 후 다시 시도해 주세요.',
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

/** 애플 로그인의 실패를 로그인 화면에 보일 코드로 — "연결 못 함"만 애플 문구로 바꾸고 나머지 원인은 카카오와 같다(COMMON-01) */
export function appleLoginErrorCodeOf(error: unknown): LoginErrorCode {
  const code = loginErrorCodeOf(error);
  return code === 'AUTH_OAUTH_UNAVAILABLE' ? 'APPLE_UNAVAILABLE' : code;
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

/**
 * 애플이 인가 결과를 돌려보낼 주소 — 지금 열린 웹 주소의 콜백.
 * 애플 인가 요청과 서버 로그인 요청(`redirectUri`)에 같은 값을 보낸다 — 서버는 글자 그대로 같아야 받는다.
 */
export function toAppleRedirectUri(origin: string): string {
  return new URL(AUTH_ROUTES.appleCallback, origin).toString();
}

const APPLE_AUTHORIZE_URL = 'https://appleid.apple.com/auth/authorize';

/** 애플 인가 화면 주소 — https://developer.apple.com/documentation/signinwithapplerestapi/request-an-authorization-to-the-sign-in-with-apple-server */
interface AppleAuthorizeParams {
  /** 그 환경의 Services ID */
  clientId: string;
  redirectUri: string;
  state: string;
}

export function buildAppleAuthorizeUrl({
  clientId,
  redirectUri,
  state,
}: AppleAuthorizeParams): string {
  const url = new URL(APPLE_AUTHORIZE_URL);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    // 이름 · 이메일(scope)을 받으려면 애플이 결과를 폼 POST 로만 돌려준다
    response_mode: 'form_post',
    scope: 'name email',
    state,
  })
    .toString()
    // 애플 문서는 scope 의 빈칸을 %20 으로 쓰라고 한다 — URLSearchParams 는 `+` 로 쓴다(값 속 진짜 `+` 는 %2B 라 겹치지 않는다)
    .replaceAll('+', '%20');
  return url.toString();
}

/** 애플 로그인을 시작하는 주소 */
export function toAppleLoginPath(next: string): string {
  return withNextPath(AUTH_ROUTES.appleLogin, next);
}

/**
 * 애플이 웹에 내려 주는 공식 로그인 버튼 이미지 — https://developer.apple.com/documentation/signinwithapplerestapi/get-a-sign-in-with-apple-button-that-is-center-aligned.
 * 시안(`5847:13589`)처럼 높이 52. 글자 크기는 높이에 따라 애플이 정한다. 폭은 좁은 휴대폰의 버튼 안에도 들어가는 값이고, 남는 폭은 버튼의 검정 바탕이 채운다.
 */
const APPLE_BUTTON_IMAGE_SIZE = { width: 240, height: 52 };

export const APPLE_BUTTON_IMAGE = {
  ...APPLE_BUTTON_IMAGE_SIZE,
  src: `https://appleid.cdn-apple.com/appleid/button?${new URLSearchParams({
    type: 'sign-in',
    color: 'black',
    border: 'false',
    border_radius: '0',
    width: String(APPLE_BUTTON_IMAGE_SIZE.width),
    height: String(APPLE_BUTTON_IMAGE_SIZE.height),
    // 화면 배율 3인 휴대폰에서도 흐리지 않게
    scale: '3',
    locale: 'ko_KR',
  }).toString()}`,
};

/**
 * 애플 화면을 웹뷰 안에서 여는 가장 낮은 앱 버전(#388). 그 전 앱은 인앱 브라우저로 열어 로그인이 앱에 남지 않는다(결정 기록 0019).
 */
const APPLE_LOGIN_MIN_APP_VERSION = '1.1.0';

/** 애플 버튼을 보이나 — 브라우저는 웹에 열었을 때(`isOpenOnWeb`), 앱 웹뷰는 셸이 새 버전일 때만. 앱에서는 심사자가 봐야 해 `isOpenOnWeb` 을 보지 않는다(#405) */
export function canUseAppleLogin(
  userAgent: string,
  isOpenOnWeb: boolean,
): boolean {
  const appVersion = readAppVersion(userAgent);
  if (appVersion === null) return isOpenOnWeb;
  return isAppVersionAtLeast(appVersion, APPLE_LOGIN_MIN_APP_VERSION);
}

/** 애플이 첫 로그인 때 콜백 폼의 `user` 칸에 싣는 JSON — 이름만 꺼내 쓴다 */
const appleUserSchema = z.object({
  name: z.object({
    firstName: z.string().default(''),
    lastName: z.string().default(''),
  }),
});

const HANGUL = /[가-힣]/;

/** 서버가 받는 이름 길이(UTF-16 기준) — 넘으면 로그인 요청 전체가 400 이다 */
export const APPLE_USER_NAME_MAX_LENGTH = 100;

/** 길이에 맞춰 자르다 이모지 같은 두 칸짜리 글자의 앞쪽만 남은 것 */
const TRAILING_HALF_CHARACTER = /[\uD800-\uDBFF]$/;

/**
 * 콜백 폼의 `user` 칸에서 서버에 보낼 이름 한 줄을 만든다. 칸이 없거나(두 번째 로그인부터) 모양이 다르거나 이름이 비었으면 null.
 * 한글 이름은 성 + 이름을 붙여 쓰고(서버 예시 "김나현"), 그 밖은 이름 · 성 순서로 띄어 쓴다. 서버가 받는 길이를 넘으면 자른다.
 */
export function toAppleUserName(user: string | null): string | null {
  if (user === null) return null;
  let json: unknown;
  try {
    json = JSON.parse(user);
  } catch {
    return null;
  }
  const parsed = appleUserSchema.safeParse(json);
  if (!parsed.success) return null;
  const firstName = parsed.data.name.firstName.trim();
  const lastName = parsed.data.name.lastName.trim();
  const name = HANGUL.test(`${lastName}${firstName}`)
    ? `${lastName}${firstName}`
    : `${firstName} ${lastName}`.trim();
  if (name === '') return null;
  return name
    .slice(0, APPLE_USER_NAME_MAX_LENGTH)
    .replace(TRAILING_HALF_CHARACTER, '');
}

/** 앱 웹뷰의 카카오톡 로그인을 시작하는 라우트 주소(POST) — 결정 기록 0024 */
export function toKakaoSdkLoginPath(next: string): string {
  return withNextPath(AUTH_ROUTES.kakaoSdkLogin, next);
}

/**
 * 카카오톡 로그인(JS SDK)을 셸이 받을 수 있는 가장 낮은 앱 버전 — 이 버전부터 셸이 SDK 의 카카오톡 주소를 OS 에 넘긴다.
 * 그 전 앱에서 켜면 Android 는 카카오톡 주소를 인앱 브라우저로 열어 로그인이 앱에 남지 않는다(결정 기록 0020 옛 앱 대응).
 */
const KAKAO_TALK_LOGIN_MIN_APP_VERSION = '1.1.0';

/** 이 브라우저에서 카카오톡 로그인(JS SDK)을 쓰나 — 앱 웹뷰이고 셸이 새 버전일 때만. 브라우저는 카카오 계정 화면이 카카오톡 버튼을 이미 보여 준다 */
export function canUseKakaoTalkLogin(userAgent: string): boolean {
  const appVersion = readAppVersion(userAgent);
  return (
    appVersion !== null &&
    isAppVersionAtLeast(appVersion, KAKAO_TALK_LOGIN_MIN_APP_VERSION)
  );
}

/**
 * 앱 웹뷰의 카카오톡 로그인 흐름 — 로그인 화면이 카카오톡에서 돌아온 뒤 로그인 화면 대신 로딩을 보이려고 쓴다(#329).
 * SDK 는 코드를 받는 순간 콜백으로 이동을 시작하고, 그 뒤로는 Android 웹뷰가 화면을 다시 그리지 않는다. 또 Android 웹뷰는
 * 다른 앱에 갔다 와도 페이지에 가려짐 · 보임 신호를 주지 않는다(12/19 실기기). 그래서 셸이 앱이 다시 앞으로 온 순간을 알려 주면(`APP_ACTIVE`)
 * 코드를 받기 전에 로딩으로 바꾼다.
 * - `idle` 시작 전 · `starting` 눌러서 시작 값 · SDK 를 받는다(로그인 화면을 덮는다, #336) · `started` SDK 를 불러 카카오톡이 앞으로 나오기를 기다린다(덮은 채)
 * - `waiting` 카카오톡이 안 나왔거나 승인하지 않고 돌아왔다(로그인 화면을 다시 보인다) · `returned` 앱으로 돌아와 코드를 기다린다(로딩) · `authorized` 코드를 받아 콜백으로 간다(로딩)
 */
export type KakaoTalkLoginPhase =
  'idle' | 'starting' | 'started' | 'waiting' | 'returned' | 'authorized';

/**
 * 흐름에서 일어나는 일 — `press` 버튼을 누름 · `start` SDK 부름 · `fail` 시작하지 못함 · `appActive` 앱이 다시 앞으로 옴 · `authorized` 코드 받음 ·
 * `timeout` 카카오톡이 안 나옴 · 돌아온 뒤 코드가 안 옴(승인하지 않고 돌아옴) · `restore` 뒤로 가기 캐시로 되살아남
 */
export type KakaoTalkLoginEvent =
  | 'press'
  | 'start'
  | 'fail'
  | 'appActive'
  | 'authorized'
  | 'timeout'
  | 'restore';

export function nextKakaoTalkLoginPhase(
  phase: KakaoTalkLoginPhase,
  event: KakaoTalkLoginEvent,
): KakaoTalkLoginPhase {
  switch (event) {
    case 'press':
      return 'starting';
    case 'start':
      return phase === 'starting' ? 'started' : phase;
    case 'appActive':
      return phase === 'started' || phase === 'waiting' ? 'returned' : phase;
    case 'authorized':
      return phase === 'idle' ? phase : 'authorized';
    case 'timeout':
      return phase === 'started' || phase === 'returned' ? 'waiting' : phase;
    case 'fail':
    case 'restore':
      return 'idle';
  }
}

/**
 * 카카오톡이 앞으로 나오기 전이라 로그인 화면을 로딩으로 덮어 두나(#336).
 * SDK 를 부른 순간 걷으면 카카오톡이 나올 때까지 로그인 화면이 다시 보인다(Android 실기기에서 약 0.6초, 12/26)
 */
export function isKakaoTalkLoginOpening(phase: KakaoTalkLoginPhase): boolean {
  return phase === 'starting' || phase === 'started';
}

/** 로그인 화면 대신 로딩을 보이나 */
export function isKakaoTalkLoginLoading(phase: KakaoTalkLoginPhase): boolean {
  return phase === 'returned' || phase === 'authorized';
}

/** 카카오 로그인을 시작하는 주소 — 로그인 화면의 버튼이 연다 */
export function toKakaoLoginPath(next: string): string {
  return withNextPath(AUTH_ROUTES.kakaoLogin, next);
}

/** 링크를 새 탭 · 새 창 · 내려받기로 여는 누름인가 — 이때는 지금 화면이 그대로 남는다 */
export function opensElsewhere(
  event: Pick<MouseEvent, 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>,
): boolean {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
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
