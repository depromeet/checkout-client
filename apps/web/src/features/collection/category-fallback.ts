/**
 * 카테고리 대체 이미지 8종 (시안 6183:42410). 썸네일이 없거나 불러오지 못한 자리에 넣는다 (INSIGHT-03 · INSIGHT-07 · IMPORT-05).
 * 3:4 는 대시보드의 진열대 · 인사이트, 1:1 은 목록 카드에 쓴다.
 * 그림에는 모서리와 테두리가 없다 — 쓰는 쪽에서 넣는다.
 */
import type { StaticImageData } from 'next/image';

import benefitSquare from '@/assets/collection/category-fallback/1x1/benefit.svg';
import contentSquare from '@/assets/collection/category-fallback/1x1/content.svg';
import designSquare from '@/assets/collection/category-fallback/1x1/design.svg';
import etcSquare from '@/assets/collection/category-fallback/1x1/etc.svg';
import lifestyleSquare from '@/assets/collection/category-fallback/1x1/lifestyle.svg';
import placeSquare from '@/assets/collection/category-fallback/1x1/place.svg';
import shoppingSquare from '@/assets/collection/category-fallback/1x1/shopping.svg';
import workStudySquare from '@/assets/collection/category-fallback/1x1/work-study.svg';
import benefit from '@/assets/collection/category-fallback/3x4/benefit.svg';
import content from '@/assets/collection/category-fallback/3x4/content.svg';
import design from '@/assets/collection/category-fallback/3x4/design.svg';
import etc from '@/assets/collection/category-fallback/3x4/etc.svg';
import lifestyle from '@/assets/collection/category-fallback/3x4/lifestyle.svg';
import place from '@/assets/collection/category-fallback/3x4/place.svg';
import shopping from '@/assets/collection/category-fallback/3x4/shopping.svg';
import workStudy from '@/assets/collection/category-fallback/3x4/work-study.svg';
import {
  type CategoryCode,
  categoryCodeSchema,
} from '@/lib/api/collection-item.schema';

export type CategoryFallbackRatio = '3:4' | '1:1';

const CATEGORY_FALLBACK: Record<
  CategoryFallbackRatio,
  Record<CategoryCode, StaticImageData>
> = {
  '3:4': {
    PLACE: place,
    SHOPPING: shopping,
    LIFESTYLE: lifestyle,
    WORK_STUDY: workStudy,
    CONTENT: content,
    DESIGN: design,
    BENEFIT: benefit,
    ETC: etc,
  },
  '1:1': {
    PLACE: placeSquare,
    SHOPPING: shoppingSquare,
    LIFESTYLE: lifestyleSquare,
    WORK_STUDY: workStudySquare,
    CONTENT: contentSquare,
    DESIGN: designSquare,
    BENEFIT: benefitSquare,
    ETC: etcSquare,
  },
};

/** 서버가 카테고리를 늘려 그림이 없는 코드가 오면 기타 그림을 쓴다 */
export function categoryFallback(
  code: string,
  ratio: CategoryFallbackRatio,
): StaticImageData {
  const known = categoryCodeSchema.safeParse(code);
  return CATEGORY_FALLBACK[ratio][known.success ? known.data : 'ETC'];
}
