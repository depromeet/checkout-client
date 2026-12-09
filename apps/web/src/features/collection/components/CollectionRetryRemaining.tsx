'use client';

import { useSuspenseQuery } from '@tanstack/react-query';

import { retryRemainingLabel } from '@/features/collection/utils';
import { importQueries } from '@/features/import/import-queries';

/** [다시 정리하기] 오른쪽 "오늘 N회 남음" — 다시 정리 한도(I-4 `retry`). 다시 정리하면 `useRetryItem` 이 한도 캐시를 고친다 */
export function CollectionRetryRemaining() {
  const { data } = useSuspenseQuery(importQueries.limits());
  return retryRemainingLabel(data.retry);
}
