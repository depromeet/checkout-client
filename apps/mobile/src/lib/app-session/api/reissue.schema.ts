import { z } from 'zod';

// A-2 `POST /api/v1/auth/reissue` — 리프레시 토큰으로 새 토큰 쌍 받기 (토큰 없이 부른다)

/** 응답 — 서버 `AuthDtos.kt` 의 `TokenResponse`. 쓴 리프레시 토큰은 폐기되고 새 토큰이 온다 */
export const reissueSchema = z.object({
  accessToken: z.string().min(1),
  accessTokenExpiresAt: z.iso.datetime({ offset: true }),
  refreshToken: z.string().min(1),
  refreshTokenExpiresAt: z.iso.datetime({ offset: true }),
});

export type ReissueResponse = z.infer<typeof reissueSchema>;
