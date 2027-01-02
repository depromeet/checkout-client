import { z } from 'zod';

import { importBatchSchema } from '@/features/import/api/import-batch.schema';

// I-8 `GET /api/v1/import/batches/current` — 한 번에 담기 진행 상황
export const getCurrentBatchSchema = z.object({
  /** 담은 적이 없거나 결과를 확인했으면(I-9) null */
  batch: importBatchSchema.nullable(),
});

export type CurrentImportBatch = z.infer<typeof getCurrentBatchSchema>;
