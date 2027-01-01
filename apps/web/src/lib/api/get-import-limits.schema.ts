import { z } from 'zod';

import { itemDailyLimitSchema } from '@/lib/api/import-card.schema';

// I-4 `GET /api/v1/import/limits` — 오늘 남은 한도
// 입력 영역 · 저장 시트를 열 때 부른다. save.used 가 save.limit 이면 입력과 저장 버튼을 끈다
export const getImportLimitsSchema = z.object({
  /** '오늘 N개 남음'은 save.limit - save.used */
  save: itemDailyLimitSchema,
  retry: itemDailyLimitSchema,
  reclassify: itemDailyLimitSchema,
  /**
   * 링크 · 이미지를 따로 센 저장 한도. 서버가 일주일 한도로 바뀌기 전에는 null 이거나 필드가 없다(spec I-4)
   */
  saveByType: z
    .object({ link: itemDailyLimitSchema, image: itemDailyLimitSchema })
    .nullable()
    .default(null),
  /** 한 번에 담을 수 있는 이미지 장수. 이미지 API 를 끈 서버는 0 이고, 아직 주지 않는 서버(운영)는 필드가 없다(spec I-4) */
  imageBatchMax: z.number().int().nullable().default(null),
});

export type ImportLimits = z.infer<typeof getImportLimitsSchema>;
