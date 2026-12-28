import { z } from 'zod';

import { displayCategorySchema } from '@/lib/api/collection-item.schema';

// S-15 `GET /api/v1/items/insight` — 최근 30일 동안 가장 많이 담은 카테고리 (INSIGHT-07)
// 3개 이상 담은 카테고리가 없으면 404 가 아니라 200 에 null 이다
export const getItemInsightSchema = z.object({
  insight: z
    .object({
      /** 기타는 오지 않는다 */
      category: displayCategorySchema,
      /** 최근 30일 동안 이 카테고리에 담은 개수 */
      count: z.number().int().positive(),
      /** `count` 에 센 저장물 중 썸네일이 있는 것. 최근 저장순 최대 3개, 없으면 [] */
      thumbnailUrls: z.array(z.string()).max(3),
    })
    .nullable(),
});

export type ItemInsight = NonNullable<
  z.infer<typeof getItemInsightSchema>['insight']
>;
