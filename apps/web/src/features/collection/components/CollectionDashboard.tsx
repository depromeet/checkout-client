'use client';

/**
 * 컬렉션 첫 화면 — 인사이트 한 줄 · 현황 · "확인이 필요한 정보" 배너 · 카테고리 진열대 (INSIGHT-01, 시안 5804:26562).
 * 현황(S-1)과 인사이트(S-15)는 따로 받는다. 인사이트가 늦거나 실패해도 나머지는 그대로 쓴다.
 * 로딩 · 실패는 부르는 쪽 경계가 맡는다 — 로딩은 `DashboardSkeleton`.
 * ⚠️ 아직 화면에 붙이지 않았다. 서버 값이 올라오면 `CollectionDashboardContent` 를 대신한다(#455)
 */
import { usePrefetchQuery, useSuspenseQuery } from '@tanstack/react-query';

import {
  collectionQueries,
  useSyncOrganizedItems,
} from '@/features/collection/collection-queries';
import { AttentionBanner } from '@/features/collection/components/AttentionBanner';
import { CategoryShelf } from '@/features/collection/components/CategoryShelf';
import { CollectionQueryBoundary } from '@/features/collection/components/CollectionQueryBoundary';
import { CountCards } from '@/features/collection/components/CountCards';
import { DashboardInsight } from '@/features/collection/components/DashboardInsight';
import { InsightHeadline } from '@/features/collection/components/InsightHeadline';
import { InsightLoadError } from '@/features/collection/components/InsightLoadError';
import { InsightSkeleton } from '@/features/collection/components/InsightSkeleton';
import { summaryPollInterval } from '@/features/collection/utils';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';

export function CollectionDashboard() {
  // 현황을 기다리는 동안 같이 받는다 — 아래에서 처음 부르면 현황 뒤에야 보낸다
  usePrefetchQuery(collectionQueries.insight());
  // 내 정보는 화면 입구(MemberGate)가 받아 두어 기다리지 않는다
  const { data: me } = useSuspenseQuery(memberQueries.me());
  const consentWithdrawn = isAiConsentWithdrawn(me);
  const { data: summary } = useSuspenseQuery({
    ...collectionQueries.summary(),
    refetchInterval: ({ state }) =>
      summaryPollInterval(state.data, consentWithdrawn),
  });
  useSyncOrganizedItems();
  const totalCount = summary.total.count;

  return (
    <>
      {totalCount === 0 ? (
        // 0개 안내는 인사이트를 받지 않아도 정해진다 — 실패했다고 막지 않는다
        <InsightHeadline insight={null} totalCount={0} />
      ) : (
        <CollectionQueryBoundary
          fallback={<InsightSkeleton />}
          renderError={({ retry }) => <InsightLoadError onLoaded={retry} />}
        >
          <DashboardInsight totalCount={totalCount} />
        </CollectionQueryBoundary>
      )}
      <div className="flex flex-col gap-12 px-[22px] py-16">
        <CountCards
          counts={{ total: totalCount, bookmarked: summary.bookmarked.count }}
        />
        {summary.attentionCount > 0 && (
          <AttentionBanner count={summary.attentionCount} />
        )}
      </div>
      <CategoryShelf categories={summary.categories} totalCount={totalCount} />
    </>
  );
}
