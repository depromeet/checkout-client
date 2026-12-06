import { z } from 'zod';

import { categorySchema } from '@/features/collection/api/collection-item.schema';

// S-8 `GET /api/v1/categories` — 고를 수 있는 카테고리. 고정 8개를 이 순서로 보여 준다
export const getCategoriesSchema = z.object({
  categories: z.array(categorySchema),
});

export type CategoryList = z.infer<typeof getCategoriesSchema>;
