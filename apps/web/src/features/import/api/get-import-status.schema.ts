import { z } from 'zod';

import {
  importCardSchema,
  importCountsSchema,
} from '@/features/import/api/import-card.schema';

// I-5 `GET /api/v1/import/items/status?ids=` — 정리 상태 확인
// 가져오기 탭을 보는 동안 정리 전 · 정리 중 카드의 ID 로 5초마다 부른다 (IMPORT-03)
export const getImportStatusSchema = z.object({
  /** 아직 정리 상태 목록에 있는 저장물의 카드. 요청한 ID 순서다 */
  items: z.array(importCardSchema),
  /** 정리 · 분류가 끝나 목록에서 빠진 저장물 — 정리 완료 토스트를 띄운다 */
  completedItemIds: z.array(z.number()),
  /**
   * 지금 두 목록의 전체 개수 — 받을 때마다 탭 개수를 이것으로 바꾼다. 서버는 늘 준다.
   * null 은 아직 확인하지 않은 쿼리의 처음 값(`NOTHING_CHECKED`)에만 쓴다
   */
  counts: importCountsSchema.nullable(),
});

export type ImportStatus = z.infer<typeof getImportStatusSchema>;
