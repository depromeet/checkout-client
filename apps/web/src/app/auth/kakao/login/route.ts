import { type NextRequest, NextResponse } from 'next/server';

import { setOAuthStateCookie } from '@/features/auth/server/cookies';
import {
  buildKakaoAuthorizeUrl,
  toKakaoRedirectUri,
} from '@/features/auth/utils';
import { AUTH_ROUTES, toSafeNextPath } from '@/lib/api/session-routes';
import { getKakaoRestApiKey } from '@/lib/env';

/**
 * 카카오 인가 화면으로 보낸다. 돌아올 주소는 지금 열린 웹 주소의 콜백이다 —
 * 로컬은 카카오 콘솔 · 서버 허용 목록에 있는 `http://localhost:3000` 에서만 로그인이 끝난다(쿠키는 포트를 가리지 않아 다른 포트도 같은 세션).
 */
export function GET(request: NextRequest) {
  const next = toSafeNextPath(request.nextUrl.searchParams.get('next'));
  const state = crypto.randomUUID();
  const authorizeUrl = buildKakaoAuthorizeUrl({
    clientId: getKakaoRestApiKey(),
    redirectUri: toKakaoRedirectUri(request.nextUrl.origin),
    state,
  });

  const response = NextResponse.redirect(authorizeUrl);
  setOAuthStateCookie(
    request,
    response,
    { state, next },
    AUTH_ROUTES.kakaoCallback,
  );
  return response;
}
