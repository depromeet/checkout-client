import { z } from 'zod';

import { categorySchema } from '@/features/collection/api/collection-item.schema';

// S-7 `POST /api/v1/items/{itemId}/category` — 카테고리 직접 고르기 (200). 요청 `{ category: <S-8 code> }`
// 미분류로 되돌릴 수 없다. 400 INVALID_INPUT, 403 AUTH_TERMS_AGREEMENT_REQUIRED, 404 ITEM_NOT_FOUND,
// 409 ITEM_CATEGORY_NOT_EDITABLE(정리 전 · 정리 중)
export const chooseItemCategorySchema = z.object({
  category: categorySchema,
});

export type ChooseItemCategoryResult = z.infer<typeof chooseItemCategorySchema>;
