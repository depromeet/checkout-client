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
  const { data: summary } = useSuspenseQuery(collectionQueries.summary());
  const isEmpty = summary.total.count === 0;

  return (
    <>
      <SummaryCards summary={summary} />
      <RecentShelf recent={summary.recent} />
      {isEmpty ? (
        <CollectionDashboardEmpty />
      ) : (
        <Link
          href={ROUTES.collectionAll}
          className="flex items-center justify-center gap-4 pt-20 pb-24 typo-label-1-normal-medium text-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
        >
          전체보기
          <CaretRightIcon className="size-dimension-16" />
        </Link>
      )}
    </>
  );
}
