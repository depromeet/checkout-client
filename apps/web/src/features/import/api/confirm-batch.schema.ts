import { z } from 'zod';

// I-9 POST /import/batches/{batchId}/confirm — 204, 본문 없음
export const confirmBatchResponseSchema = z.null();
