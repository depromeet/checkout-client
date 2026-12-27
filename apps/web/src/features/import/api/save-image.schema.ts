import { z } from 'zod';

import { itemCardSchema } from '@/lib/api/collection-item.schema';
import { itemDailyLimitSchema } from '@/lib/api/import-card.schema';

// I-11 `POST /api/v1/items/images` — 올린 이미지 한 장 담기
// 새로 담으면 201, 이미 담은 이미지면 200 이고 alreadySaved 가 참이다
export const saveImageSchema = z.object({
  /** 참이면 이미 담은 이미지 — 새로 만들지 않고 기존 저장물의 메모도 바꾸지 않는다 */
  alreadySaved: z.boolean(),
  item: itemCardSchema,
  /** 이번 주 이미지 한도 */
  imageLimit: itemDailyLimitSchema,
});

export type SaveImageResult = z.infer<typeof saveImageSchema>;
