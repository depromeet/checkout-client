/**
 * 카테고리 대체 이미지 8종, 3:4 (시안 6183:42410). 썸네일이 없거나 불러오지 못한 자리에 넣는다 (INSIGHT-03 · INSIGHT-07).
 * 그림에는 모서리와 테두리가 없다 — 쓰는 쪽에서 넣는다.
 */
import type { StaticImageData } from 'next/image';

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

const CATEGORY_FALLBACK: Record<CategoryCode, StaticImageData> = {
  PLACE: place,
  SHOPPING: shopping,
  LIFESTYLE: lifestyle,
  WORK_STUDY: workStudy,
  CONTENT: content,
  DESIGN: design,
  BENEFIT: benefit,
  ETC: etc,
};

/** 서버가 카테고리를 늘려 그림이 없는 코드가 오면 기타 그림을 쓴다 */
export function categoryFallback(code: string): StaticImageData {
  const known = categoryCodeSchema.safeParse(code);
  return CATEGORY_FALLBACK[known.success ? known.data : 'ETC'];
}
