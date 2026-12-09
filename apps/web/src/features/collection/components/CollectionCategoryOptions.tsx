'use client';

import { useSuspenseQuery } from '@tanstack/react-query';

import { Radio } from '@/components/radio/Radio';
import type { CategoryCode } from '@/features/collection/api/collection-item.schema';
import { collectionQueries } from '@/features/collection/collection-queries';

interface CollectionCategoryOptionsProps {
  /** 고른 카테고리. 미분류면 null — 아무것도 골라져 있지 않다 */
  value: CategoryCode | null;
  onValueChange: (value: CategoryCode) => void;
}

/**
 * 카테고리 고르기 시트의 목록 — S-8 이 주는 고정 8개를 그 순서대로 (spec S-8). 시안 `Radio` Medium.
 * 시트에서만 받는 조회라 경계는 시트가 둔다(C-63)
 */
export function CollectionCategoryOptions({
  value,
  onValueChange,
}: CollectionCategoryOptionsProps) {
  const { data } = useSuspenseQuery(collectionQueries.categories());

  return (
    // 칸 사이는 시안 사진에서 잰 값(줄 간격 약 42)에 가장 가까운 간격 토큰
    <div className="flex flex-col gap-20 py-12">
      {data.categories.map((category) => (
        <Radio
          key={category.code}
          name="category"
          value={category.code}
          checked={value === category.code}
          onChange={() => onValueChange(category.code)}
        >
          {category.name}
        </Radio>
      ))}
    </div>
  );
}
