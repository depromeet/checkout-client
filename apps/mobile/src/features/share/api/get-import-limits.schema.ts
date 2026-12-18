import { z } from 'zod';

import { dailyLimitSchema } from '@/features/share/api/daily-limit.schema';

// I-4 `GET /api/v1/import/limits` — 오늘 남은 한도. 동의를 철회해도 부를 수 있다
// 다시 정리(`retry`) · 재분류(`reclassify`) 한도도 오지만 확장은 저장 한도만 읽는다

export const getImportLimitsSchema = z.object({
  save: dailyLimitSchema,
});

export type ImportLimits = z.infer<typeof getImportLimitsSchema>;
