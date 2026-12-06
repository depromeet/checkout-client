import { z } from 'zod';

import { itemCardSchema } from '@/features/collection/api/collection-item.schema';

const countSchema = z.object({ count: z.number().int().nonnegative() });

// S-1 `GET /api/v1/items/summary` — 현황 카드
// 저장물이 0개면 개수는 모두 0, recent 는 [], lastSavedAt 은 null. 네 값은 같은 시점에 읽는다
export const getItemSummarySchema = z.object({
  unconfirmed: z.object({
    count: z.number().int().nonnegative(),
    /** 미확인 저장물 중 가장 최근에 저장한 시각. 미확인이 없으면 null */
    lastSavedAt: z.iso.datetime().nullable(),
    /** 가장 최근 미확인 저장물 2개의 썸네일, 최근 것부터. 이미지가 없는 자리는 null, 미확인이 2개보다 적으면 그 개수만 */
    thumbnailUrls: z.array(z.string().nullable()).max(2),
  }),
  /** 전체 개수. 0 이면 0개 화면을 그린다 */
  total: countSchema,
  bookmarked: countSchema,
  /** 최근 저장한 정보. 최근 저장순 최대 4개 — 남는 칸은 웹이 대체 그래픽으로 채운다 */
  recent: z.array(itemCardSchema).max(4),
});

export type ItemSummary = z.infer<typeof getItemSummarySchema>;
