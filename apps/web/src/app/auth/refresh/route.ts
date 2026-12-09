import { type NextRequest, NextResponse } from 'next/server';

import { reissue } from '@/features/auth/auth-api';
import {
  clearSessionCookies,
  readRefreshCookie,
  setSessionCookies,
} from '@/features/auth/server/cookies';
import {
  forbiddenOriginResponse,
  invalidRefreshTokenResponse,
  isSameOrigin,
  upstreamErrorResponse,
} from '@/features/auth/server/responses';
import { ApiError } from '@/lib/api/api-error';
import type { RefreshResult } from '@/lib/api/session';

/**
 * 리프레시 쿠키로 서버에서 새 토큰 쌍을 받아, 리프레시는 쿠키로 바꿔 심고 액세스만 본문으로 준다.
 * 리프레시 쿠키가 없거나 서버가 쓸 수 없는 토큰이라고 하면(401) 쿠키를 지운다 — 화면은 로그인 화면으로 간다.
 * 로그인됨 표시만 남으면 proxy 가 로그인 화면에서 회원 화면으로 되돌려 둘 사이를 끝없이 오간다.
 * 이 라우트는 토큰을 쥐므로 요청 · 응답 본문을 로그에 남기지 않는다.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return forbiddenOriginResponse();

  const refreshToken = readRefreshCookie(request);
  if (refreshToken === null) {
    const response = invalidRefreshTokenResponse();
    clearSessionCookies(request, response);
    return response;
  }

  try {
    const tokens = await reissue(refreshToken);
    const body: RefreshResult = { data: { accessToken: tokens.accessToken } };
    const response = NextResponse.json(body);
    setSessionCookies(
      request,
      response,
      tokens.refreshToken,
      tokens.refreshTokenExpiresAt,
    );
    return response;
  } catch (error) {
    const response = upstreamErrorResponse(error);
    if (error instanceof ApiError && error.status === 401)
      clearSessionCookies(request, response);
    return response;
  }
}
