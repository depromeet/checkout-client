// 세션이 오가는 경로 — 인증 라우트(BFF)와, 세션이 끝나면 API 클라이언트가 보내는 로그인 화면 주소.
// API 클라이언트(401 → 재발급 → 로그인 화면)가 써야 해서 기반 코드인 lib/api 에 둔다.
// 화면 경로(첫 화면 · 로그인 화면)는 화면 경로 상수 `ROUTES` 에서 꺼낸다(C-11).

import { WEB_REFRESH_COOKIE } from '@checkout/shared';

import { ROUTES } from '@/lib/routes';

/** 인증 라우트 핸들러가 모인 곳. 리프레시 쿠키의 Path 와 늘 같아야 해서 그 값을 그대로 쓴다 — 앱도 이 경로로 쿠키를 읽는다(결정 기록 0025) */
export const AUTH_BASE_PATH = WEB_REFRESH_COOKIE.path;

/**
 * 인증을 맡는 Next 라우트 핸들러(BFF). 리프레시 토큰 쿠키는 `Path=/auth` 라 이 아래로만 실린다.
 * 서버 API(`/api/v1/*`)와 겹치지 않게 `/auth` 에 둔다 — 결정 기록 0011.
 */
export const AUTH_ROUTES = {
  /** GET — 카카오 인가 화면으로 보낸다. `?next=` 는 로그인 뒤 갈 곳 */
  kakaoLogin: '/auth/kakao/login',
  /** POST — 앱 웹뷰의 카카오톡 로그인을 시작한다. state 쿠키를 심고 SDK 에 넘길 값을 돌려준다(결정 기록 0024). `?next=` 는 로그인 뒤 갈 곳 */
  kakaoSdkLogin: '/auth/kakao/sdk-login',
  /** GET — 카카오가 돌려보내는 곳. 카카오 콘솔 · 서버에 등록하는 리다이렉트 URI */
  kakaoCallback: '/auth/kakao/callback',
  /** GET — 애플 인가 화면으로 보낸다. `?next=` 는 로그인 뒤 갈 곳 */
  appleLogin: '/auth/apple/login',
  /** POST — 애플이 인가 결과를 폼으로 보내는 곳(`form_post`). 애플 콘솔(Services ID) · 서버에 등록하는 Return URL */
  appleCallback: '/auth/apple/callback',
  /** POST — 리프레시 쿠키로 새 액세스 토큰을 받는다 */
  refresh: '/auth/refresh',
  /** POST — 리프레시 쿠키를 지우고 서버에도 로그아웃을 알린다 */
  logout: '/auth/logout',
} as const;

/** 경로만 풀어 보려고 붙이는 가짜 출처 — 풀린 주소의 출처가 이것과 다르면 밖으로 나가는 주소다 */
const SAME_ORIGIN_PROBE = 'http://same-origin.invalid';

/**
 * 로그인 뒤 돌아갈 곳(`?next=`)을 우리 사이트 안의 경로로만 받는다.
 * 밖으로 보내는 주소(`https://…` · `//evil.com` · `/\evil.com`)와, 로그인 · 인증 · 가입 동의 경로(다시 돌아오면 맴돈다)는 첫 화면으로 바꾼다.
 * 가입 동의는 동의를 마치면 `?next=` 로 가는 화면이라, 그곳이 다시 가입 동의면 양식이 한 번 더 뜬다. 거기서 여는 회원탈퇴도 동의한 뒤 갈 곳이 아니다.
 * 문자열 모양만 보면 `/<탭>/evil.com` 처럼 URL 파서가 지우는 글자로 빠져나가므로, 실제로 풀어 본 주소로 판정한다.
 * 풀어 본 경로가 `//` 로 시작하면(`/.//evil.com` → `//evil.com`) 다시 쓸 때 다른 사이트가 되므로 막는다.
 */
export function toSafeNextPath(value: string | null | undefined): string {
  if (value === null || value === undefined || !value.startsWith('/'))
    return ROUTES.home;
  const resolved = new URL(value, SAME_ORIGIN_PROBE);
  if (resolved.origin !== SAME_ORIGIN_PROBE) return ROUTES.home;
  const path = `${resolved.pathname}${resolved.search}${resolved.hash}`;
  if (path.startsWith('//')) return ROUTES.home;
  if (
    isUnder(path, ROUTES.login) ||
    isUnder(path, AUTH_BASE_PATH) ||
    isUnder(path, ROUTES.signupConsent) ||
    isUnder(path, ROUTES.signupWithdraw)
  )
    return ROUTES.home;
  return path;
}

function isUnder(path: string, base: string) {
  return (
    path === base ||
    ['/', '?', '#'].some((next) => path.startsWith(`${base}${next}`))
  );
}

/** `path` 뒤에 `?next=` 를 붙인다. 돌아갈 곳이 첫 화면이거나 안전하지 않으면 붙이지 않는다 */
export function withNextPath(path: string, next: string) {
  const safeNext = toSafeNextPath(next);
  if (safeNext === ROUTES.home) return path;
  return `${path}?${new URLSearchParams({ next: safeNext }).toString()}`;
}

/** 로그인 화면 주소 — 로그인 뒤 `next` 로 돌아온다 */
export function toLoginPath(next: string): string {
  return withNextPath(ROUTES.login, next);
}

/** 로그인한 회원만 보는 화면 — proxy 가 로그인됨 표시가 없으면 로그인 화면으로 보낸다 */
export const MEMBER_ROUTES = [
  ROUTES.home,
  ROUTES.chat,
  ROUTES.collection,
  ROUTES.import,
  ROUTES.bulkImport,
  ROUTES.mypage,
  ROUTES.signupConsent,
  ROUTES.signupWithdraw,
] as const;

interface ProxyRequest {
  pathname: string;
  /** `?` 를 포함한 쿼리 — 없으면 빈 문자열 */
  search: string;
  /** 로그인됨 표시 쿠키가 있나 */
  hasSession: boolean;
}

/**
 * 화면을 그리기 전에 로그인 여부로 보낼 곳 — 그대로 두면 null.
 * - 로그인 안 된 사람이 회원 화면에 오면 로그인 화면으로(로그인 뒤 지금 주소로 돌아온다)
 * - 로그인된 사람이 로그인 화면에 오면 돌아갈 곳(`?next=`, 없으면 첫 화면)으로 — PRD COMMON-06
 * 낙관적 확인이다 — 표시는 있는데 세션이 끝났으면 화면의 API 요청이 401 → 재발급 실패로 로그인 화면에 보낸다.
 * 가입 동의가 남았는지는 회원 상태라 여기서 모른다 — 화면 입구(`MemberGate` · `SignupConsentGate`)가 가른다.
 */
export function toProxyRedirect({
  pathname,
  search,
  hasSession,
}: ProxyRequest): string | null {
  if (isUnder(pathname, ROUTES.login))
    return hasSession
      ? toSafeNextPath(new URLSearchParams(search).get('next'))
      : null;
  if (!hasSession && MEMBER_ROUTES.some((route) => isUnder(pathname, route)))
    return toLoginPath(`${pathname}${search}`);
  return null;
}
