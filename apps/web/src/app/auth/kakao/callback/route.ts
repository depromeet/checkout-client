import { type NextRequest, NextResponse } from 'next/server';

import { kakaoLogin } from '@/features/auth/auth-api';
import {
  clearOAuthStateCookie,
  readOAuthStateCookie,
  setRefreshCookie,
} from '@/features/auth/server/cookies';
import {
  loginErrorCodeOf,
  toKakaoRedirectUri,
  toLoginErrorPath,
} from '@/features/auth/utils';
import { api } from '@/lib/api/client';
import {
  toLoginPath,
  toSafeNextPath,
  withNextPath,
} from '@/lib/api/session-routes';
import { ROUTES } from '@/lib/routes';

/** 카카오 인가 화면에서 사용자가 "취소"를 누르면 오는 값 */
const KAKAO_USER_CANCELLED = 'access_denied';

/**
 * 카카오가 돌려보낸 인가 코드로 서버에 로그인하고, 리프레시 토큰을 이 도메인의 httpOnly 쿠키로 심는다.
 * 액세스 토큰은 넘기지 않는다 — 화면의 첫 API 요청이 401 을 받으면 리프레시 쿠키로 받아 간다.
 * 이 라우트는 토큰을 쥐므로 요청 · 응답 본문을 로그에 남기지 않는다.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const saved = readOAuthStateCookie(request);
  // 쿠키 값도 밖에서 온 입력이다 — 심을 때 검사했어도 꺼낼 때 다시 본다
  const next = toSafeNextPath(saved === null ? null : saved.next);

  const redirect = (path: string) => {
    const response = NextResponse.redirect(
      new URL(path, request.nextUrl.origin),
    );
    clearOAuthStateCookie(request, response);
    return response;
  };

  if (params.get('error') === KAKAO_USER_CANCELLED)
    return redirect(toLoginPath(next));

  const code = params.get('code');
  // state 가 다르면 우리가 시작하지 않은 로그인이다(로그인 CSRF) — 코드를 서버에 보내지 않는다
  if (code === null || saved === null || params.get('state') !== saved.state)
    return redirect(toLoginErrorPath('AUTH_INVALID_OAUTH_CODE', next));

  try {
    // 서버는 이 주소로 카카오와 코드를 바꾼다 — 카카오 인가 요청에 보낸 주소와 같아야 한다(W-09-3)
    const login = await api.post(
      KAKAO_LOGIN_API_PATH,
      kakaoLoginResponseSchema,
      {
        body: {
          code,
          redirectUri: toKakaoRedirectUri(request.nextUrl.origin),
        },
      },
    );
    // 약관 동의가 남았으면(첫 로그인 등) 가입 동의를 거쳐 가려던 곳으로 간다(A-1 · COMMON-03)
    const response = redirect(
      login.termsAgreementRequired
        ? withNextPath(ROUTES.signupConsent, next)
        : next,
    );
    setRefreshCookie(
      request,
      response,
      login.refreshToken,
      login.refreshTokenExpiresAt,
    );
    return response;
  } catch (error) {
    return redirect(toLoginErrorPath(loginErrorCodeOf(error), next));
  }
}
