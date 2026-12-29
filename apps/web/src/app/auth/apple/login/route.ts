import { type NextRequest, NextResponse } from 'next/server';

import { setOAuthStateCookie } from '@/features/auth/server/cookies';
import {
  buildAppleAuthorizeUrl,
  toAppleRedirectUri,
} from '@/features/auth/utils';
import { AUTH_ROUTES, toSafeNextPath } from '@/lib/api/session-routes';
import { getAppleClientId } from '@/lib/env';

/**
 * 애플 인가 화면으로 보낸다. 돌아올 주소는 지금 열린 웹 주소의 콜백이다 —
 * 애플은 `localhost` · http 주소를 Return URL 로 받지 않아, 애플 콘솔(Services ID) · 서버 허용 목록에 있는 dev · 운영 주소에서만 로그인이 끝난다.
 */
export function GET(request: NextRequest) {
  const next = toSafeNextPath(request.nextUrl.searchParams.get('next'));
  const state = crypto.randomUUID();
  const authorizeUrl = buildAppleAuthorizeUrl({
    clientId: getAppleClientId(),
    redirectUri: toAppleRedirectUri(request.nextUrl.origin),
    state,
  });

  const response = NextResponse.redirect(authorizeUrl);
  setOAuthStateCookie(
    request,
    response,
    { state, next },
    AUTH_ROUTES.appleCallback,
  );
  return response;
}
