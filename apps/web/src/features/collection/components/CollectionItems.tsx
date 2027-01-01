'use client';

/**
 * 새 목록의 카드 — 최근 저장순으로 이어 불러온다 (INSIGHT-04, 시안 5804:27937 · 빈 화면 5804:29297 · 5804:28035).
 * 목록은 화면(`CollectionItemsScreen`)이 받아 넘긴다. 첫 쪽을 받은 뒤에만 그린다
 */
import { useState } from 'react';

import type { UseInfiniteQueryResult } from '@tanstack/react-query';

import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import { CollectionBookmarkToast } from '@/features/collection/components/CollectionBookmarkToast';
import { CollectionListBlank } from '@/features/collection/components/CollectionListBlank';
import { CollectionListCard } from '@/features/collection/components/CollectionListCard';
import { CollectionListPagination } from '@/features/collection/components/CollectionListPagination';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import { useKoreaCalendarDay } from '@/features/collection/useKoreaCalendarDay';
import { type ListKind, listItemSource } from '@/features/collection/utils';
import type { ItemPage, ListConditions } from '@/lib/api/get-items.schema';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

interface CollectionItemsProps {
  kind: ListKind;
  conditions: ListConditions;
  /** 이어 받은 쪽들 */
  pages: ItemPage[];
  /** 다음 쪽을 받는 데 쓰는 값 */
  query: Pick<
    UseInfiniteQueryResult,
    | 'hasNextPage'
    | 'isFetching'
    | 'isFetchingNextPage'
    | 'isFetchNextPageError'
    | 'fetchNextPage'
  >;
  isUnconfirmedOnly: boolean;
  isConsentWithdrawn: boolean;
}

export function CollectionItems({
  kind,
  conditions,
  pages,
  query,
  isUnconfirmedOnly,
  isConsentWithdrawn,
}: CollectionItemsProps) {
  const items = pages.flatMap((page) => page.items);
  // "미확인만 보기"에서 비면 저절로 꺼져 전체로 돌아간다 — 그사이 담은 것이 없다고 안내하지 않는다
  const isEmpty = items.length === 0 && !query.hasNextPage;
  const now = useKoreaCalendarDay();
  // 띄운 차례 — 이어 누르면 토스트를 처음부터 다시 센다. 0 이면 닫혀 있다
  const [organizingNoticeTurn, setOrganizingNoticeTurn] = useState(0);
  useCloseOnHide(() => setOrganizingNoticeTurn(0));

  const handleLoadMore = () => {
    void query.fetchNextPage({ cancelRefetch: false });
  };

  return (
    <>
      {isEmpty && !isUnconfirmedOnly && (
        <CollectionListBlank
          kind={kind === 'BOOKMARKED' ? kind : (conditions.itemType ?? 'LINK')}
        />
      )}
      {!isEmpty && (
        <ul className="px-20 pb-24">
          {items.map((item) => (
            <li key={item.itemId}>
              <CollectionListCard
                item={item}
                source={listItemSource(kind, conditions)}
                now={now}
                isConsentWithdrawn={isConsentWithdrawn}
                onOrganizingPress={() =>
                  setOrganizingNoticeTurn((turn) => turn + 1)
                }
              />
            </li>
          ))}
        </ul>
      )}
      {query.isFetchNextPageError ? (
        <CollectionLoadError onRetry={handleLoadMore} />
      ) : null}
      {query.hasNextPage && !query.isFetching && !query.isFetchNextPageError ? (
        <CollectionListPagination onLoad={handleLoadMore} />
      ) : null}
      {query.isFetchingNextPage ? (
        <div aria-busy="true" className="h-16" />
      ) : null}
      <CollectionBookmarkToast itemId={null} />
      {organizingNoticeTurn > 0 && (
        <FloatingToast
          key={organizingNoticeTurn}
          onDone={() => setOrganizingNoticeTurn(0)}
        >
          <Toast>정리가 끝나면 볼 수 있어요.</Toast>
        </FloatingToast>
      )}
    </>
  );
}
