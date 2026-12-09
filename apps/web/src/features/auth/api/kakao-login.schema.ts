import { z } from 'zod';

// `POST /api/v1/auth/kakao/login` — 카카오 인가 코드로 로그인

/** 응답 — 서버 `AuthDtos.kt` 의 `LoginResponse` */
export const kakaoLoginSchema = z.object({
  memberId: z.number(),
  /** 이번 로그인으로 가입했는지 */
  newMember: z.boolean(),
  /** 참이면 약관 동의가 남았다 — 로그인 콜백이 가입 동의로 보낸다(COMMON-03) */
  termsAgreementRequired: z.boolean(),
  accessToken: z.string().min(1),
  accessTokenExpiresAt: z.iso.datetime({ offset: true }),
  refreshToken: z.string().min(1),
  refreshTokenExpiresAt: z.iso.datetime({ offset: true }),
});

export type KakaoLoginResponse = z.infer<typeof kakaoLoginSchema>;
