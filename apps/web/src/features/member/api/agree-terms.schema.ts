import { z } from 'zod';

/**
 * A-4 `POST /api/v1/members/me/terms-agreements` — 본문 `{ termsTypes }`, 응답 204(본문 없음).
 * 아직 동의하지 않은 필수 약관이 빠지면 400 `AUTH_REQUIRED_TERMS_NOT_AGREED`.
 * 외부 AI 전송 동의를 철회한 뒤 다시 동의할 때도 이것에 `AI_TRANSFER` 를 보낸다.
 */
export const agreeTermsSchema = z.null();
