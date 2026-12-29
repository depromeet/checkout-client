import { type NextRequest, NextResponse } from 'next/server';

import type { KakaoSdkLogin } from '@/features/auth/api/kakao-sdk-login.schema';
import { setOAuthStateCookie } from '@/features/auth/server/cookies';
import {
  forbiddenOriginResponse,
  isSameOrigin,
} from '@/features/auth/server/responses';
import { toKakaoRedirectUri } from '@/features/auth/utils';
import { AUTH_ROUTES, toSafeNextPath } from '@/lib/api/session-routes';
import { getKakaoJavascriptKey } from '@/lib/env';

/**
 * 앱 웹뷰의 카카오톡 로그인을 시작한다(결정 기록 0024) — 인가 화면으로 보내는 `/auth/kakao/login` 과 같은 state 쿠키를 심고,
 * 브라우저가 카카오 JS SDK 의 `Kakao.Auth.authorize()` 에 넘길 값을 돌려준다. 코드는 같은 콜백(`/auth/kakao/callback`)으로 돌아온다.
 * 쿠키를 심는 일이라 GET 이 아니라 POST 이고, 재발급 · 로그아웃처럼 우리 화면에서 온 것만 받는다 — 남이 state 를 덮어써 진행 중인 로그인을 깨지 못하게.
 * JavaScript 키가 없는 배포면 쿠키 없이 503 — 버튼이 지금 링크(카카오 계정 화면)로 간다. 던지면 누를 때마다 서버 오류 로그가 쌓인다.
 */
export function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return forbiddenOriginResponse();

  const javascriptKey = getKakaoJavascriptKey();
  if (javascriptKey === null) return new NextResponse(null, { status: 503 });

  const next = toSafeNextPath(request.nextUrl.searchParams.get('next'));
  const state = crypto.randomUUID();
  const body: KakaoSdkLogin = {
    javascriptKey,
    redirectUri: toKakaoRedirectUri(request.nextUrl.origin),
    state,
  };

  const response = NextResponse.json({ data: body });
  setOAuthStateCookie(
    request,
    response,
    { state, next },
    AUTH_ROUTES.kakaoCallback,
  );
  return response;
}
