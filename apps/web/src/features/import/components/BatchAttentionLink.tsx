'use client';

import Link from 'next/link';

import { useInfiniteQuery } from '@tanstack/react-query';

import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { collectionQueries } from '@/features/collection/collection-queries';
import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import { BATCH_TYPE_NAME } from '@/features/import/utils';
import { batchAttentionRoute } from '@/lib/routes';

interface BatchAttentionLinkProps {
  batch: ImportBatch;
}

/**
 * 담기 결과의 "확인이 필요한 링크 N개" — 누르면 이번에 담은 것만 모은 목록으로 간다 (PRD IMPORT-08, 시안 4953:49338).
 * 담기(I-8)의 개수는 결과를 확인하면 더 오지 않는다. 목록에서 해결하고 돌아왔을 때 옛 개수가 남지 않게 목록(S-13)의 개수를 쓰고,
 * 받기 전이거나 받지 못했으면 담기의 개수를 보인다(C-17 보조 조회)
 */
export function BatchAttentionLink({ batch }: BatchAttentionLinkProps) {
  const { data } = useInfiniteQuery(
    collectionQueries.attention('RETRY', batch.batchId),
  );
  const counts = data === undefined ? null : data.pages[0].counts;
  const count =
    counts === null ? batch.attentionCount : counts.retry + counts.memo;
  if (count === 0) return null;

  return (
    <Link
      href={batchAttentionRoute(batch.batchId)}
      className="flex items-center justify-between gap-8 rounded-12 bg-secondary-50 px-16 py-14 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
    >
      <span className="typo-body-2-normal-medium text-gray-600">
        확인이 필요한 {BATCH_TYPE_NAME[batch.type]}
      </span>{' '}
      <span className="flex items-center gap-2 typo-body-1-normal-bold text-secondary-500">
        {count}개
        <CaretRightIcon className="size-dimension-18" />
      </span>
    </Link>
  );
}
