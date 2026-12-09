import { z } from 'zod';

import { itemCardSchema } from '@/features/collection/api/collection-item.schema';

/** S-2 `filter`. ALL 전체(기본), UNCONFIRMED 미확인, BOOKMARKED 북마크 */
export const itemFilterSchema = z.enum(['ALL', 'UNCONFIRMED', 'BOOKMARKED']);

// S-2 `GET /api/v1/items?filter=&cursor=&size=` — 목록. 세 목록 모두 최근 저장순(북마크 목록도 저장한 시각 순)
export const getItemsSchema = z.object({
  /** 이 필터의 전체 개수. 첫 페이지(cursor 없이 부름)에만 오고, 이어 받는 페이지는 null */
  count: z.number().int().nonnegative().nullable(),
  items: z.array(itemCardSchema),
  /** 다음 페이지 커서. null 이면 끝. 해석하지 않고 그대로 돌려보낸다 */
  nextCursor: z.string().nullable(),
});

export type ItemFilter = z.infer<typeof itemFilterSchema>;
export type ItemPage = z.infer<typeof getItemsSchema>;
