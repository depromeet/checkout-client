import { z } from 'zod';

/** 서버 `TermsType` — 서비스 이용약관 · 개인정보 수집 · 이용 · 외부 AI 전송 동의 */
export const TERMS_TYPES = ['SERVICE', 'PRIVACY', 'AI_TRANSFER'] as const;

export const termsTypeSchema = z.enum(TERMS_TYPES);

export type TermsType = z.infer<typeof termsTypeSchema>;

export const termsAgreementStatusSchema = z.object({
  type: termsTypeSchema,
  /** 가입할 때 필수로 받는 약관인지 */
  required: z.boolean(),
  /** 지금 받는 약관 버전 */
  version: z.string(),
  /** 지금 버전에 동의한 상태인지. 외부 AI 전송 동의는 기록이 없어도 참(철회하지 않았으면 참) */
  agreed: z.boolean(),
  /** 지금 버전에 마지막으로 동의한 시각. 동의 기록이 없으면 null */
  agreedAt: z.iso.datetime({ offset: true }).nullable(),
});

export type TermsAgreementStatus = z.infer<typeof termsAgreementStatusSchema>;

/**
 * A-6 `GET /api/v1/members/me/terms-agreements` 응답 — 서버 `TermsAgreementStatusesResponse`.
 * 서버는 약관 종류마다 한 줄씩 늘 준다. 화면이 쓰는 외부 AI 전송 동의 줄은 `aiTransfer` 로 꺼내 두고,
 * 그 줄이 없으면 계약이 깨진 것이라 여기서 실패시킨다(응답 계약 불일치로 화면에 실패가 보인다).
 */
export const termsAgreementsSchema = z
  .object({ agreements: z.array(termsAgreementStatusSchema) })
  .transform((value, context) => {
    const aiTransfer = value.agreements.find(
      (agreement) => agreement.type === 'AI_TRANSFER',
    );
    if (aiTransfer === undefined) {
      context.addIssue({
        code: 'custom',
        message: '외부 AI 전송 동의(AI_TRANSFER) 줄이 없다',
      });
      return z.NEVER;
    }
    return { ...value, aiTransfer };
  });

export type TermsAgreements = z.infer<typeof termsAgreementsSchema>;
