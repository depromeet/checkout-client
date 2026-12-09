import { type NextRequest, NextResponse } from 'next/server';

import { ApiError } from '@/lib/api/api-error';

/** 리프레시 쿠키가 없거나 쓸 수 없을 때 — 서버 `AUTH_INVALID_REFRESH_TOKEN` 과 같은 코드 · 문구 */
const INVALID_REFRESH_TOKEN = {
  code: 'AUTH_INVALID_REFRESH_TOKEN',
  message: '로그인이 만료되었습니다. 다시 로그인해 주세요.',
} as const;

const FORBIDDEN_ORIGIN = {
  code: 'AUTH_FORBIDDEN_ORIGIN',
  message: '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
} as const;

/** 응답을 못 받은 실패 — 웹이 쓰는 문구(`api-error.ts`)와 같게 */
const UPSTREAM_UNAVAILABLE = {
  code: 'AUTH_UPSTREAM_UNAVAILABLE',
  message: '서버에 연결하지 못했어요. 연결 상태를 확인해 주세요.',
} as const;

/**
 * 쿠키로 인증하는 POST 는 우리 화면에서 온 것만 받는다(CSRF). 브라우저는 POST 에 Origin 을 싣는다.
 * SameSite=Lax 로 다른 사이트의 POST 에는 쿠키가 안 실리지만, 같은 사이트의 다른 출처까지 막으려고 한 번 더 본다.
 */
export function isSameOrigin(request: NextRequest) {
  return request.headers.get('origin') === request.nextUrl.origin;
}

export function forbiddenOriginResponse() {
  return NextResponse.json(FORBIDDEN_ORIGIN, { status: 403 });
}

export function invalidRefreshTokenResponse() {
  return NextResponse.json(INVALID_REFRESH_TOKEN, { status: 401 });
}

/** 서버 API 실패를 화면에 그대로 넘긴다 — 서버의 code · message 를 살리고, 응답을 못 받았으면 502 */
export function upstreamErrorResponse(error: unknown) {
  if (
    error instanceof ApiError &&
    error.kind === 'http' &&
    error.status !== null
  )
    return NextResponse.json(
      { code: error.code ?? UPSTREAM_UNAVAILABLE.code, message: error.message },
      { status: error.status },
    );
  return NextResponse.json(UPSTREAM_UNAVAILABLE, { status: 502 });
}
