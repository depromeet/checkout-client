import { z } from 'zod';

/**
 * 서버 `TermsType` — 서비스 이용약관 · 개인정보 수집 · 이용 · 외부 AI 전송 동의.
 * 여러 엔드포인트가 같이 쓰는 조각(C-51) — A-6 응답의 `type`, A-4 본문의 `termsTypes`, A-7 주소의 `{type}`.
 */
export const TERMS_TYPES = ['SERVICE', 'PRIVACY', 'AI_TRANSFER'] as const;

export const termsTypeSchema = z.enum(TERMS_TYPES);

export type TermsType = z.infer<typeof termsTypeSchema>;
