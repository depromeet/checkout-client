import { z } from 'zod';

import { retryStateSchema } from '@/lib/api/get-item.schema';
import { listCardSchema } from '@/lib/api/get-items.schema';
import { failReasonSchema } from '@/lib/api/item.schema';

/** S-13 `group` — RETRY 정리하지 못한 것, MEMO 메모가 필요한 것. 한 저장물은 한 묶음에만 있다 */
export type AttentionGroup = 'RETRY' | 'MEMO';

/** S-13 의 묶음마다 센 개수. 둘을 더하면 S-1 의 `attentionCount` 다 */
export const attentionCountsSchema = z.object({
  /** 정리하지 못한 것 */
  retry: z.number().int().nonnegative(),
  /** 메모가 필요한 것 */
  memo: z.number().int().nonnegative(),
});

/** 확인이 필요한 정보 한 건. `MEMO` 묶음에서는 `failReason` 이 null, `retry` 가 HIDDEN 이다 */
export const attentionItemSchema = z.object({
  card: listCardSchema,
  failReason: failReasonSchema.nullable(),
  retry: retryStateSchema,
});

// S-13 `GET /api/v1/items/attention?group=RETRY|MEMO&cursor=&size=` — 확인이 필요한 정보 (PRD 4-1)
export const getAttentionItemsSchema = z.object({
  /** `group` 과 상관없이 둘 다 온다. 첫 페이지에만 오고, 이어 받는 페이지는 null */
  counts: attentionCountsSchema.nullable(),
  items: z.array(attentionItemSchema),
  nextCursor: z.string().nullable(),
});

export type AttentionPage = z.infer<typeof getAttentionItemsSchema>;
export type AttentionItem = z.infer<typeof attentionItemSchema>;
