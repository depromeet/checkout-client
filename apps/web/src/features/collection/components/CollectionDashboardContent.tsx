'use client';

import Link from 'next/link';

import { useSuspenseQuery } from '@tanstack/react-query';

import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionDashboardEmpty } from '@/features/collection/components/CollectionDashboardEmpty';
import { RecentShelf } from '@/features/collection/components/RecentShelf';
import { SummaryCards } from '@/features/collection/components/SummaryCards';
import { ROUTES } from '@/lib/routes';

export function CollectionDashboardContent() {
  const { data: summary, dataUpdatedAt } = useSuspenseQuery(
    collectionQueries.summary(),
  );
  // 현황을 받은 시각을 기준으로 저장 시점을 표시한다.
  const now = new Date(dataUpdatedAt);
  const isEmpty = summary.total.count === 0;

  return (
    <>
      <SummaryCards summary={summary} now={now} />
      <RecentShelf recent={summary.recent} />
      {isEmpty ? (
        <>
          <CollectionDashboardEmpty />
          <Link
            href={ROUTES.import}
            className="flex items-center justify-center gap-4 pt-20 pb-24 typo-label-1-normal-medium text-text-neutral focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong"
          >
            정보 가져오기
            <CaretRightIcon className="size-dimension-16" />
          </Link>
        </>
      ) : null}
    </>
  );
}
