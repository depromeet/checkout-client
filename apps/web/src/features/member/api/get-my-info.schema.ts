import { z } from 'zod';

/** A-5 `GET /api/v1/members/me` 응답 — 서버 `AuthDtos.kt` 의 `MyInfoResponse` */
export const myInfoSchema = z.object({
  memberId: z.number(),
  /** 카카오 닉네임 · 애플 이름. 애플이 이름을 주지 않았으면 서버가 "회원"으로 준다 */
  nickname: z.string(),
  /** 로그인 방식 */
  loginProvider: z.enum(['KAKAO', 'APPLE']),
  /** 로그인한 계정의 가린 이메일(`hy****@kakao.com`). 받지 못했으면 null */
  email: z.string().nullable(),
  /** 가입 시각 */
  joinedAt: z.iso.datetime({ offset: true }),
  /** 참이면 약관 동의가 남았다 — 로그인 응답(A-1)과 같은 뜻. 외부 AI 전송 동의 철회로는 참이 되지 않는다 */
  termsAgreementRequired: z.boolean(),
  /** 외부 AI 전송 동의 상태. 거짓이면 철회한 상태(A-7) */
  aiTransferAgreed: z.boolean(),
});

export type MyInfo = z.infer<typeof myInfoSchema>;
