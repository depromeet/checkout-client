import { z } from 'zod';

import { itemDailyLimitSchema } from '@/features/import/api/import-card.schema';

// I-4 `GET /api/v1/import/limits` — 오늘 남은 한도
// 입력 영역 · 저장 시트를 열 때 부른다. save.used 가 save.limit 이면 입력과 저장 버튼을 끈다
export const getImportLimitsSchema = z.object({
  /** '오늘 N개 남음'은 save.limit - save.used */
  save: itemDailyLimitSchema,
  retry: itemDailyLimitSchema,
  reclassify: itemDailyLimitSchema,
});

export type ImportLimits = z.infer<typeof getImportLimitsSchema>;
