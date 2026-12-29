import { z } from 'zod';

// A-5 `GET /api/v1/members/me` — 내 정보. 확장은 저장을 막는 회원 상태만 읽는다
// 웹 `features/member/api/get-my-info.schema.ts` 의 일부 칸이다

export const myInfoSchema = z.object({
  /** 참이면 약관 동의가 남았다(가입을 마치지 않음). 외부 AI 전송 동의 철회로는 참이 되지 않는다 */
  termsAgreementRequired: z.boolean(),
  /** 외부 AI 전송 동의 상태. `termsAgreementRequired` 가 거짓일 때 거짓이면 철회한 상태(A-7) */
  aiTransferAgreed: z.boolean(),
});

export type MyInfo = z.infer<typeof myInfoSchema>;
