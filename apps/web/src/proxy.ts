import { type NextRequest, NextResponse } from 'next/server';

import { hasSessionCookie } from '@/features/auth/server/cookies';
import { toProxyRedirect } from '@/lib/api/session-routes';

/**
 * 화면을 그리기 전에 로그인 여부로 가른다 — 로그인됨 표시 쿠키(결정 기록 0011)만 보는 낙관적 확인.
 * 무엇을 어디로 보낼지는 `toProxyRedirect` 가 정한다. 서버 API 는 부르지 않는다(Next 문서: proxy 는 느린 조회용이 아니다).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const to = toProxyRedirect({
    pathname,
    search,
    hasSession: hasSessionCookie(request),
  });
  if (to === null) return NextResponse.next();
  return NextResponse.redirect(new URL(to, request.nextUrl.origin));
}

// 회원 화면(MEMBER_ROUTES)과 로그인 화면에서만 돈다 — 정적 파일 · 인증 라우트(/auth) · 약관 화면은 거치지 않는다.
// matcher 는 빌드 때 읽어 상수만 쓸 수 있다 — MEMBER_ROUTES 를 바꾸면 여기도 같이 바꾼다
export const config = {
  matcher: [
    '/',
    '/chat/:path*',
    '/collection/:path*',
    '/import/:path*',
    '/bulk-import/:path*',
    '/mypage/:path*',
    '/signup/consent',
    '/login',
  ],
};
