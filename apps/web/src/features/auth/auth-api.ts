import { appleLoginSchema } from '@/features/auth/api/apple-login.schema';
import {
  type KakaoLoginResponse,
  kakaoLoginSchema,
} from '@/features/auth/api/kakao-login.schema';
import { logoutSchema } from '@/features/auth/api/logout.schema';
import {
  type ReissueResponse,
  reissueSchema,
} from '@/features/auth/api/reissue.schema';
import { api } from '@/lib/api/client';

// 인증이 부르는 서버 API — 주소를 정하고 부른 뒤 응답 스키마로 검사한 값을 돌려준다.
// 인증 라우트(`app/auth/*/route.ts`)만 부른다. 토큰을 주고받으므로 요청 · 응답 본문을 로그에 남기지 않는다(결정 기록 0011).

export const AUTH_API = {
  kakaoLogin: '/auth/kakao/login',
  appleLogin: '/auth/apple/login',
  logout: '/auth/logout',
  reissue: '/auth/reissue',
} as const;

interface KakaoLoginParams {
  code: string;
  /** 카카오 인가 요청에 보낸 콜백 주소 — 서버는 이 주소로 카카오와 코드를 바꾼다 */
  redirectUri: string;
}

/** 카카오 인가 코드로 로그인 */
export function kakaoLogin({
  code,
  redirectUri,
}: KakaoLoginParams): Promise<KakaoLoginResponse> {
  return api.post(AUTH_API.kakaoLogin, kakaoLoginSchema, {
    body: { code, redirectUri },
  });
}

interface AppleLoginParams {
  code: string;
  /** 애플 인가 요청에 보낸 콜백 주소 — 서버는 이 주소로 애플과 코드를 바꾼다 */
  redirectUri: string;
  /** 애플이 첫 로그인 때만 주는 이름. 없으면 보내지 않는다 */
  name: string | null;
}

/** 애플 인가 코드로 로그인 — 응답은 카카오 로그인과 같다 */
export function appleLogin({
  code,
  redirectUri,
  name,
}: AppleLoginParams): Promise<KakaoLoginResponse> {
  return api.post(AUTH_API.appleLogin, appleLoginSchema, {
    body: name === null ? { code, redirectUri } : { code, redirectUri, name },
  });
}

/** 이 기기의 리프레시 토큰을 서버에서 지운다 (204) */
export function logout(refreshToken: string): Promise<null> {
  return api.post(AUTH_API.logout, logoutSchema, {
    body: { refreshToken },
  });
}

/** 리프레시 토큰으로 새 토큰 쌍을 받는다. 쓴 리프레시 토큰은 서버에서 폐기된다 */
export function reissue(refreshToken: string): Promise<ReissueResponse> {
  return api.post(AUTH_API.reissue, reissueSchema, {
    body: { refreshToken },
  });
}
