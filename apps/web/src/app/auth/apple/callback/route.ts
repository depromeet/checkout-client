import { type NextRequest, NextResponse } from 'next/server';

import { appleLogin } from '@/features/auth/auth-api';
import {
  clearAppleNameCookie,
  clearOAuthStateCookie,
  readAppleNameCookie,
  readOAuthStateCookie,
  setAppleNameCookie,
  setSessionCookies,
} from '@/features/auth/server/cookies';
import {
  appleLoginErrorCodeOf,
  toAppleRedirectUri,
  toAppleUserName,
  toLoginErrorPath,
} from '@/features/auth/utils';
import {
  AUTH_ROUTES,
  toLoginPath,
  toSafeNextPath,
  withNextPath,
} from '@/lib/api/session-routes';
import { ROUTES } from '@/lib/routes';

/** 애플 인가 화면에서 사용자가 "취소"를 누르면 오는 값 */
const APPLE_USER_CANCELLED = 'user_cancelled_authorize';

/** POST 에 대한 응답으로 GET 이동을 시킨다 — 기본값(307)은 브라우저가 폼을 다음 주소에 다시 POST 한다 */
const SEE_OTHER = 303;

/** 폼을 읽지 못하면(본문이 폼이 아님) 빈 폼으로 보고 로그인 실패로 처리한다 */
async function readForm(request: NextRequest): Promise<FormData> {
  try {
    return await request.formData();
  } catch {
    return new FormData();
  }
}

/** 폼 칸의 글자 값 — 칸이 없거나 파일이면 null */
function textOf(form: FormData, name: string): string | null {
  const value = form.get(name);
  return typeof value === 'string' ? value : null;
}

/**
 * 애플이 폼 POST 로 돌려보낸 인가 코드로 서버에 로그인하고, 리프레시 토큰을 이 도메인의 httpOnly 쿠키로 심는다.
 * 애플 사이트에서 오는 요청이라 출처 검사(`isSameOrigin`)를 하지 않는다 — 우리가 시작한 로그인인지는 state 쿠키로 가린다.
 * 액세스 토큰은 넘기지 않는다 — 화면의 첫 API 요청이 401 을 받으면 리프레시 쿠키로 받아 간다.
 * 이 라우트는 토큰을 쥐므로 요청 · 응답 본문을 로그에 남기지 않는다.
 */
export async function POST(request: NextRequest) {
  const form = await readForm(request);
  const saved = readOAuthStateCookie(request);
  // 쿠키 값도 밖에서 온 입력이다 — 심을 때 검사했어도 꺼낼 때 다시 본다
  const next = toSafeNextPath(saved === null ? null : saved.next);

  const redirect = (path: string) => {
    const response = NextResponse.redirect(
      new URL(path, request.nextUrl.origin),
      SEE_OTHER,
    );
    clearOAuthStateCookie(request, response, AUTH_ROUTES.appleCallback);
    return response;
  };

  if (textOf(form, 'error') === APPLE_USER_CANCELLED)
    return redirect(toLoginPath(next));

  const code = textOf(form, 'code');
  // state 가 다르면 우리가 시작하지 않은 로그인이다(로그인 CSRF) — 코드를 서버에 보내지 않는다
  if (code === null || saved === null || textOf(form, 'state') !== saved.state)
    return redirect(toLoginErrorPath('AUTH_INVALID_OAUTH_CODE', next));

  // 애플은 이름을 첫 로그인 때만 준다 — 그 로그인이 실패했으면 보관해 둔 이름을 쓴다
  const appleName = toAppleUserName(textOf(form, 'user'));

  try {
    // 서버는 이 주소로 애플과 코드를 바꾼다 — 애플 인가 요청에 보낸 주소와 같아야 한다
    const login = await appleLogin({
      code,
      redirectUri: toAppleRedirectUri(request.nextUrl.origin),
      name: appleName ?? readAppleNameCookie(request),
    });
    // 약관 동의가 남았으면(첫 로그인 등) 가입 동의를 거쳐 가려던 곳으로 간다(A-1 · COMMON-03)
    const response = redirect(
      login.termsAgreementRequired
        ? withNextPath(ROUTES.signupConsent, next)
        : next,
    );
    setSessionCookies(
      request,
      response,
      login.refreshToken,
      login.refreshTokenExpiresAt,
    );
    clearAppleNameCookie(response);
    return response;
  } catch (error) {
    const response = redirect(
      toLoginErrorPath(appleLoginErrorCodeOf(error), next),
    );
    if (appleName !== null) setAppleNameCookie(response, appleName);
    return response;
  }
}
