import { z } from 'zod';

/**
 * A-4 `POST /api/v1/members/me/terms-agreements` — 본문 `{ termsTypes, versions }`, 응답 204(본문 없음).
 * `versions` 가 서버의 지금 버전보다 낮으면 204 여도 기록하지 않는다 — 동의 화면이 다시 뜬다.
 * 아직 동의하지 않은 필수 약관이 빠지면 400 `AUTH_REQUIRED_TERMS_NOT_AGREED`.
 * 외부 AI 전송 동의를 철회한 뒤 다시 동의할 때도 이것에 `AI_TRANSFER` 를 보낸다.
 */
export const agreeTermsSchema = z.null();
