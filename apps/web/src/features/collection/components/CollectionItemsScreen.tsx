'use client';

/**
 * 목록 화면 — 제목 · 탭 · "N개"와 "미확인만 보기" · 카테고리 선택 시트 (INSIGHT-02 · INSIGHT-04, 시안 5804:27937 · 5804:28017).
 * 고른 카테고리 · 탭 · "미확인만 보기"는 주소에서 읽고 쓴다.
 * ⚠️ C-17 위반: 목록을 경계에 맡기지 않고 여기서 받는다. 경계에 맡기면 실패한 동안 이 조회를 보는 곳이 없어,
 * 나갔다 들어오거나 다른 탭을 보고 오거나 정리가 끝나도 다시 받지 않고 실패 화면이 남는다. #484 에서 경계를 고치면 되돌린다.
 * 받기 전이나 실패하면 탭은 이름만 보이고 "N개"와 "미확인만 보기"는 숨긴다 (PRD 4-3 화면 상태).
 * 개수는 늘 "미확인만 보기"를 끈 목록의 것이다. 켜도 탭 개수가 바뀌지 않고, 미확인이 0개가 됐는지도 여기서 안다.
 */
import { useSearchParams } from 'next/navigation';
import { useEffect, useEffectEvent, useState } from 'react';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import {
  collectionQueries,
  useSyncOrganizedItems,
} from '@/features/collection/collection-queries';
import { CategoryPickerSheet } from '@/features/collection/components/CategoryPickerSheet';
import { CollectionItems } from '@/features/collection/components/CollectionItems';
import { CollectionListTitleBar } from '@/features/collection/components/CollectionListTitleBar';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import { ItemTypeTab } from '@/features/collection/components/ItemTypeTab';
import { ListFilterBar } from '@/features/collection/components/ListFilterBar';
import {
  firstItemType,
  hasListCard,
  hasOrganizingCard,
  hasStoppedNotice,
  isLoadFailure,
  type ListKind,
  type ListView,
  listTitle,
  listTotals,
  listViewHref,
  summaryPollInterval,
  summaryStaleTime,
  toListConditions,
  toListView,
} from '@/features/collection/utils';
import { AiReagreeDialog } from '@/features/consent/components/AiReagreeDialog';
import { ConsentWithdrawnNotice } from '@/features/consent/components/ConsentWithdrawnNotice';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';
import { cn } from '@/lib/cn';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

/** 동의를 철회해 정리가 멈춘 것이 있을 때 (COMMON-03, 시안 6641:26872) */
const STOPPED_NOTICE =
  '외부 AI 전송 동의를 철회해서 정리가 멈췄어요. 다시 동의하면 정리를 시작해요.';

interface CollectionItemsScreenProps {
  kind: ListKind;
}

export function CollectionItemsScreen({ kind }: CollectionItemsScreenProps) {
  const view = toListView(useSearchParams());
  const { categoryCode } = view;
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isReagreeOpen, setIsReagreeOpen] = useState(false);
  // 다른 화면에 갔다 돌아오면 떠 있던 확인 창은 닫혀 있다(#170)
  useCloseOnHide(() => setIsReagreeOpen(false));

  // Next 라우터 대신 주소만 바꾼다 — 라우터가 `useSearchParams` 를 맞춰 주고, 서버에 화면을 다시 묻지 않는다.
  // 기록을 쌓지 않아 뒤로 가기 한 번이면 목록에 들어오기 전 화면이다
  const changeView = (next: ListView) =>
    window.history.replaceState(null, '', listViewHref(kind, next));

  // 탭을 고르지 않았으면 링크 목록의 개수로 먼저 열 탭을 정한다. 이미지 탭을 열었어도 계속 본다 —
  // 이미지만 있다가 링크를 담고 다시 들어오면 링크 탭부터 연다 (INSIGHT-04)
  const { data: linkCounts = null } = useInfiniteQuery({
    ...collectionQueries.list(kind, toListConditions(categoryCode, 'LINK')),
    enabled: kind === 'ALL' && view.itemType === null,
    select: ({ pages: [first] }) => (first === undefined ? null : first.counts),
  });
  const itemType =
    kind === 'BOOKMARKED' ? null : (view.itemType ?? firstItemType(linkCounts));
  const conditions = toListConditions(categoryCode, itemType);
  const list = useInfiniteQuery({
    ...collectionQueries.list(kind, conditions),
    // 같은 카테고리에서 탭만 바꾸면 새 탭을 받는 동안에도 두 탭의 개수를 그대로 보인다
    placeholderData: (previous, query) =>
      query !== undefined && query.queryKey[3].category === conditions.category
        ? previous
        : undefined,
  });
  const totals = list.data === undefined ? null : listTotals(list.data.pages);
  const isAllConfirmed =
    totals !== null &&
    !list.isPlaceholderData &&
    totals.counts.unconfirmed === 0;

  // 이 조회를 켜 둔 동안이 곧 "미확인만 보기"가 켜진 상태다. 켠 채로 미확인이 0개가 되면 꺼진다 (INSIGHT-02) —
  // 북마크를 끄는 중인 마지막 카드는 성공할 때까지 남으므로 그때까지는 켜 둔다 (INSIGHT-06)
  const unconfirmedList = useInfiniteQuery({
    ...collectionQueries.list(kind, { ...conditions, confirmed: false }),
    enabled: ({ state }) =>
      view.isUnconfirmedOnly && (!isAllConfirmed || hasListCard(state.data)),
  });
  const isUnconfirmedOnly = unconfirmedList.isEnabled;

  // "미확인만 보기"를 켰어도 개수는 거르기 전 목록에서 읽으므로 둘 다 받아야 그린다
  const queries = isUnconfirmedOnly ? [list, unconfirmedList] : [list];
  const isFailed = queries.some(isLoadFailure);
  const isReady = queries.every(
    ({ data, isPlaceholderData }) => data !== undefined && !isPlaceholderData,
  );
  const shown = isUnconfirmedOnly ? unconfirmedList : list;

  // 내 정보는 화면 입구(MemberGate)가 받아 둔다. 받기 전이면 철회가 아닌 것으로 그린다
  const { data: me } = useQuery({ ...memberQueries.me(), enabled: false });
  const isConsentWithdrawn = me !== undefined && isAiConsentWithdrawn(me);

  // 카테고리 이름과 고를 카테고리. 정리 중인 것이 있으면 5초마다 다시 받고, 결과가 바뀌면 목록을 다시 받는다 (INSIGHT-01).
  // 카드의 정리 상태 확인(S-12)은 부르지 않는다 — 정리 중인 카드가 없는 카테고리 목록까지 현황 하나로 같게 안다.
  // 받지 못해도 목록은 쓸 수 있어 기다리지 않는다 — 그동안 카테고리 이름은 비고 선택 화살표는 없다
  const isListOrganizing = queries.some(({ data }) => hasOrganizingCard(data));
  const { data: summary } = useQuery({
    ...collectionQueries.summary(),
    refetchInterval: ({ state }) =>
      summaryPollInterval(state.data, isConsentWithdrawn, isListOrganizing),
    staleTime: ({ state }) =>
      summaryStaleTime(state.data, isConsentWithdrawn, isListOrganizing),
  });
  useSyncOrganizedItems();

  // 마지막 북마크를 끄면 개수가 먼저 0 이 된다 — 카드가 빠질 때까지 줄을 남겨 카드가 위로 튀지 않게 한다 (INSIGHT-06)
  const hasFilterBar =
    totals !== null &&
    !list.isPlaceholderData &&
    !isFailed &&
    (totals.count > 0 || hasListCard(list.data));
  const isStopped =
    isConsentWithdrawn &&
    hasStoppedNotice(
      kind,
      categoryCode,
      summary === undefined ? 0 : summary.inProgressCount,
      hasOrganizingCard(list.data),
    );

  // ⚠️ C-18 예외: 미확인은 상세에서 원문을 열거나 다른 기기에서 보아 0개가 되기도 해, 여기에는 옮길 핸들러가 없다.
  // 꺼진 것을 주소에 남겨 두면 새로 담았을 때 저절로 다시 켜져, 0개가 된 때 주소에서도 뺀다
  const isEmptied = view.isUnconfirmedOnly && !isUnconfirmedOnly;
  const turnOffUnconfirmedOnly = useEffectEvent(() =>
    changeView({ ...view, isUnconfirmedOnly: false }),
  );
  useEffect(() => {
    if (isEmptied) turnOffUnconfirmedOnly();
  }, [isEmptied]);

  const handleRetry = () => {
    for (const { refetch } of queries.filter(isLoadFailure)) void refetch();
  };

  return (
    <>
      <CollectionListTitleBar
        title={listTitle(
          kind,
          categoryCode,
          summary === undefined ? [] : summary.categories,
        )}
        onPickCategory={
          kind === 'ALL' && summary !== undefined && summary.total.count > 0
            ? () => setIsPickerOpen(true)
            : null
        }
      />
      {itemType !== null && (
        <ItemTypeTab
          value={itemType}
          onValueChange={(next) => changeView({ ...view, itemType: next })}
          counts={totals === null ? null : totals.counts}
        />
      )}
      {hasFilterBar && (
        <ListFilterBar
          count={isUnconfirmedOnly ? totals.counts.unconfirmed : totals.count}
          isUnconfirmedOnly={isUnconfirmedOnly}
          onUnconfirmedOnlyChange={(next) =>
            changeView({ ...view, isUnconfirmedOnly: next })
          }
          unconfirmedCount={totals.counts.unconfirmed}
        />
      )}
      {/* 탭을 바꾸거나 목록을 받지 못해도 남는다. 목록과 함께 스크롤된다 */}
      {isStopped && (
        <div className={cn('px-20 pb-8', hasFilterBar ? 'pt-8' : 'pt-16')}>
          <ConsentWithdrawnNotice onReagree={() => setIsReagreeOpen(true)}>
            {STOPPED_NOTICE}
          </ConsentWithdrawnNotice>
        </div>
      )}
      {isFailed && (
        <div className="flex flex-1 flex-col justify-center">
          <CollectionLoadError onRetry={handleRetry} />
        </div>
      )}
      {!isFailed && !isReady && <LoadingStatus />}
      {!isFailed && isReady && shown.data !== undefined && (
        <CollectionItems
          kind={kind}
          conditions={conditions}
          pages={shown.data.pages}
          query={shown}
          isUnconfirmedOnly={isUnconfirmedOnly}
          isConsentWithdrawn={isConsentWithdrawn}
        />
      )}
      {summary !== undefined && (
        <CategoryPickerSheet
          open={isPickerOpen}
          onOpenChange={setIsPickerOpen}
          categories={summary.categories}
          value={categoryCode}
          // 다른 카테고리는 새 목록이라 탭은 처음부터 정한다. "미확인만 보기"는 카테고리와 함께 거르는 것이라 남긴다
          onValueChange={(next) =>
            changeView({ ...view, categoryCode: next, itemType: null })
          }
        />
      )}
      <AiReagreeDialog open={isReagreeOpen} onOpenChange={setIsReagreeOpen} />
    </>
  );
}
