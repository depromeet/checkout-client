import { z } from 'zod';

import {
  importCardSchema,
  itemDailyLimitSchema,
} from '@/features/import/api/import-card.schema';

// I-3 `POST /api/v1/items/{itemId}/retry` — 다시 정리하기 (202)
export const retryItemSchema = z.object({
  /** 다시 정리를 받아들인 저장물의 카드. chip 이 PENDING 이다 */
  item: importCardSchema,
  retryLimit: itemDailyLimitSchema,
});

export type RetryItemResult = z.infer<typeof retryItemSchema>;
