'use client';

import { useSuspenseQuery } from '@tanstack/react-query';

import { retryRemainingLabel } from '@/features/collection/utils';
import { itemQueries } from '@/lib/query/item-queries';

/** [다시 분류하기] 오른쪽 "오늘 N회 남음" — 재분류 한도(I-4 `reclassify`). 재분류하면 `useReclassifyItem` 이 한도 캐시를 고친다 */
export function CollectionReclassifyRemaining() {
  const { data } = useSuspenseQuery(itemQueries.limits());
  return retryRemainingLabel(data.reclassify);
}
