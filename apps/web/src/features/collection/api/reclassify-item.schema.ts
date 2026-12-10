import { z } from 'zod';

import { reclassifyStateSchema } from '@/lib/api/get-item.schema';
import { itemDailyLimitSchema } from '@/lib/api/import-card.schema';

// S-9 `POST /api/v1/items/{itemId}/reclassify` — 재분류 요청 (202). 요청 본문 없음.
// 403 AUTH_TERMS_AGREEMENT_REQUIRED, 404 ITEM_NOT_FOUND,
// 409 ITEM_RECLASSIFY_NOT_ALLOWED(정리 전 · 정리 중 · 정리 실패 · 재분류 대상 아님 · 메모를 고치지 않음 · 이미 재분류 중),
// 429 ITEM_RECLASSIFY_LIMIT_EXCEEDED(오늘 5번을 다 씀)
export const reclassifyItemSchema = z.object({
  /** 받아들인 직후라 늘 `IN_PROGRESS` — 이 값이 아니게 될 때까지 S-3 을 5초마다 다시 부른다 */
  reclassify: reclassifyStateSchema,
  /** 오늘 쓴 재분류 횟수 · 하루 횟수 · 다시 세는 시각 (I-4 `reclassify` 와 같은 모양) */
  reclassifyLimit: itemDailyLimitSchema,
});

export type ReclassifyItemResult = z.infer<typeof reclassifyItemSchema>;
