'use client';

import Link from 'next/link';

import { useSuspenseQuery } from '@tanstack/react-query';

import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionDashboardEmpty } from '@/features/collection/components/CollectionDashboardEmpty';
import { RecentShelf } from '@/features/collection/components/RecentShelf';
import { SummaryCards } from '@/features/collection/components/SummaryCards';
import { useLocalCalendarDay } from '@/features/collection/useLocalCalendarDay';
import { ROUTES } from '@/lib/routes';

export function CollectionDashboardContent() {
  const { data: summary } = useSuspenseQuery(collectionQueries.summary());
  const now = useLocalCalendarDay();
  const isEmpty = summary.total.count === 0;
  const moveLink = isEmpty
    ? { href: ROUTES.import, label: '정보 가져오기' }
    : { href: ROUTES.collectionAll, label: '최근 저장물로 이동(전체보기)' };

  return (
    <>
      <SummaryCards summary={summary} now={now} />
      <RecentShelf recent={summary.recent} />
      {isEmpty ? <CollectionDashboardEmpty /> : null}
      <Link
        href={moveLink.href}
        className="flex items-center justify-center gap-4 pt-20 pb-24 typo-label-1-normal-medium text-text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong"
      >
        {moveLink.label}
        <CaretRightIcon className="size-dimension-16" />
      </Link>
    </>
  );
}
