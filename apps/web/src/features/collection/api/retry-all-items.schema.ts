import { z } from 'zod';

import { itemDailyLimitSchema } from '@/lib/api/import-card.schema';

// S-14 `POST /api/v1/items/retry-all` — 정리하지 못한 것 모두 다시 정리 (202). 요청 본문 없음. 개수와 상관없이 하루 5회 중 1회로 센다
// 403 AUTH_TERMS_AGREEMENT_REQUIRED, 429 ITEM_RETRY_LIMIT_EXCEEDED
export const retryAllItemsSchema = z.object({
  /** 이번에 다시 정리하기로 한 개수. 다시 정리할 것이 없으면 0 이고 횟수도 세지 않는다 */
  acceptedCount: z.number().int().nonnegative(),
  retryLimit: itemDailyLimitSchema,
});

export type RetryAllItemsResult = z.infer<typeof retryAllItemsSchema>;
