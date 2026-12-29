import { z } from 'zod';

import { importBatchSchema } from '@/features/import/api/import-batch.schema';
import { itemDailyLimitSchema } from '@/lib/api/import-card.schema';

// I-7 `POST /api/v1/import/batches` — 한 번에 담기. 전부 담거나 하나도 담지 않는다
// 담으면 201, 모두 이미 담은 것이면 200 이고 batch 가 null 이다
export const createImportBatchSchema = z.object({
  batch: importBatchSchema.nullable(),
  /** 이미 담았거나 요청 안에서 겹쳐 뺀 수 */
  duplicateCount: z.number().int(),
  /** 담은 종류(링크나 이미지)의 이번 주 한도 */
  limit: itemDailyLimitSchema,
});

export type CreateImportBatchResult = z.infer<typeof createImportBatchSchema>;
