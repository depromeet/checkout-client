import { z } from 'zod';

import {
  importCardSchema,
  itemDailyLimitSchema,
} from '@/features/import/api/import-card.schema';

// I-1 `POST /api/v1/items` — 링크 저장
// 새로 저장하면 201, 이미 저장한 링크면 200 이고 alreadySaved 가 참이다 (저장 개수에 세지 않는다)
export const saveItemSchema = z.object({
  /** 참이면 이미 저장한 링크 — 새로 만들지 않고 기존 저장물의 메모도 바꾸지 않는다 */
  alreadySaved: z.boolean(),
  /** 새로 저장했으면 새 카드(정리 전), 이미 저장한 링크면 기존 저장물의 카드 */
  item: importCardSchema,
  /** '오늘 N개 남음'을 고친다 */
  saveLimit: itemDailyLimitSchema,
});

export type SaveItemResult = z.infer<typeof saveItemSchema>;
