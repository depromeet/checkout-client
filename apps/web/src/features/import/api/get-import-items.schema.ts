import { z } from 'zod';

import {
  importCardSchema,
  importCountsSchema,
} from '@/features/import/api/import-card.schema';

// I-2 `GET /api/v1/import/items?filter=&cursor=&size=` — 정리 상태 목록

/** `ALL` 전체(기본), `UNCLASSIFIED` 미분류 */
export const importFilterSchema = z.enum(['ALL', 'UNCLASSIFIED']);

export const getImportItemsSchema = z.object({
  /** 두 목록의 전체 개수. `filter` 와 상관없이 둘 다 준다. 첫 쪽에만 오고 이어 받는 쪽은 null */
  counts: importCountsSchema.nullable(),
  /** 최근 저장순 */
  items: z.array(importCardSchema),
  /** 다음 페이지 커서. null 이면 끝이다. 해석하지 않고 그대로 돌려보낸다 */
  nextCursor: z.string().nullable(),
});

export type ImportFilter = z.infer<typeof importFilterSchema>;
export type ImportItemsPage = z.infer<typeof getImportItemsSchema>;
