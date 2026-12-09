import { z } from 'zod';

/**
 * A-7 `DELETE /api/v1/members/me/terms-agreements/{type}` — 응답 204(본문 없음).
 * 철회할 수 있는 것은 `AI_TRANSFER` 뿐이고, 이미 철회했어도 204 다.
 */
export const withdrawTermsSchema = z.null();
