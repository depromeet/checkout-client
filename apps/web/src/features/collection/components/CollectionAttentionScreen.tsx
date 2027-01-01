'use client';

/**
 * "확인이 필요한 정보" 화면 — "정리하지 못했어요"와 "메모가 필요해요" 두 묶음 (PRD 4-1, 시안 5804:26956).
 * 한 번에 담기 결과에서 들어오면 이번에 담은 것만 보인다(`batchId`, IMPORT-08).
 * 묶음마다 따로 이어 불러온다. 없는 묶음은 그리지 않고, 둘 다 비면 컬렉션으로 옮긴다.
 * 다시 정리한 결과는 현황의 정리 중인 개수로 안다 — 바뀌면 두 묶음을 다시 받는다(`useSyncOrganizedItems`).
 * 이 화면에서 다시 정리한 것은 끝나면 토스트로 알리고(`useRetryJobs`), 빠진 카드는 접는다(`useLeavingCards`).
 * ⚠️ C-17 위반: 두 묶음을 경계에 맡기지 않고 여기서 받는다. 경계에 맡기면 실패한 동안 이 조회를 보는 곳이 없어,
 * 나갔다 들어오거나 다른 탭을 보고 와도 다시 받지 않고 실패 화면이 남는다. #484 에서 경계를 고치면 되돌린다(`CollectionItemsScreen` 과 같다).
 */
import { useState } from 'react';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import type { UpdateItemMemoResult } from '@/features/collection/api/update-item-memo.schema';
import {
  collectionQueries,
  useRetryAllItems,
  useSyncOrganizedItems,
} from '@/features/collection/collection-queries';
import { AttentionAllResolved } from '@/features/collection/components/AttentionAllResolved';
import { AttentionFold } from '@/features/collection/components/AttentionFold';
import { AttentionHeading } from '@/features/collection/components/AttentionHeading';
import { AttentionMemoGroup } from '@/features/collection/components/AttentionMemoGroup';
import { AttentionReasonSheet } from '@/features/collection/components/AttentionReasonSheet';
import { AttentionRetryGroup } from '@/features/collection/components/AttentionRetryGroup';
import { CollectionDetailToast } from '@/features/collection/components/CollectionDetailToast';
import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import { NextPageLoader } from '@/features/collection/components/NextPageLoader';
import { useLeavingCards } from '@/features/collection/useLeavingCards';
import { useRetryJobs } from '@/features/collection/useRetryJobs';
import {
  attentionItems,
  type AttentionPages,
  type DetailToast,
  isLoadFailure,
  RETRY_FAILED_TOAST,
  retryOutcomeToast,
  retryPollInterval,
  shouldNotifyRetryFailure,
  summaryPollInterval,
} from '@/features/collection/utils';
import { ConsentRequiredDialog } from '@/features/consent/components/ConsentRequiredDialog';
import {
  memberQueries,
  useRefetchMeOnConsentBlock,
} from '@/features/member/member-queries';
import {
  isAiConsentWithdrawn,
  isConsentRequiredError,
} from '@/features/member/utils';
import type { AttentionGroup } from '@/lib/api/get-attention-items.schema';
import { ROUTES } from '@/lib/routes';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

const TOAST = {
  /** 하루 분류 한도를 다 썼거나 분류할 대상이 아니면 메모만 저장된다(`saved`) (PROCESS-02) */
  classifying: {
    message: '메모를 저장하고 카테고리 분류를 시작했어요.',
    status: 'positive',
    undo: null,
  },
  saved: { message: '메모를 저장했어요.', status: 'positive', undo: null },
  saveFailed: {
    message: '메모를 저장하지 못했어요. 다시 시도해 주세요.',
    status: 'negative',
    undo: null,
  },
} as const satisfies Record<string, DetailToast>;

/** 아직 받지 않은 묶음 */
const NOT_RECEIVED: AttentionPages = { pages: [] };

interface ShownToast extends DetailToast {
  /** 같은 결과가 이어져도 처음부터 다시 세도록 띄운 차례를 쥔다 */
  turn: number;
}

interface CollectionAttentionScreenProps {
  /** 이번에 한 번에 담은 것만 볼 때의 담기 번호. 모두 보면 null */
  batchId: number | null;
}

export function CollectionAttentionScreen({
  batchId,
}: CollectionAttentionScreenProps) {
  const [toast, setToast] = useState<ShownToast | null>(null);
  const [isConsentDialogOpen, setIsConsentDialogOpen] = useState(false);
  // 안내 창은 묶음 안이 아니라 여기서 연다 — 읽는 동안 묶음이 비어 접혀도 창은 남는다
  const [reason, setReason] = useState<AttentionGroup | null>(null);
  // 다른 화면에 갔다 돌아오면 떠 있던 토스트 · 창은 닫혀 있다(#170)
  useCloseOnHide(() => {
    setToast(null);
    setIsConsentDialogOpen(false);
    setReason(null);
  });
  const showToast = (next: DetailToast) =>
    setToast((current) => ({
      ...next,
      turn: current === null ? 1 : current.turn + 1,
    }));
  const { jobs, watch } = useRetryJobs(batchId, (outcome) =>
    showToast(retryOutcomeToast(outcome)),
  );

  // 내 정보는 화면 입구(MemberGate)가 받아 둔다. 받기 전이면 철회가 아닌 것으로 그린다
  const { data: me } = useQuery({ ...memberQueries.me(), enabled: false });
  const isConsentWithdrawn = me !== undefined && isAiConsentWithdrawn(me);
  // 정리 중인 개수를 보려고 받는다. 받지 못해도 이 화면은 그대로 쓴다
  const { data: summary } = useQuery({
    ...collectionQueries.summary(),
    refetchInterval: ({ state }) =>
      summaryPollInterval(state.data, isConsentWithdrawn),
  });
  useSyncOrganizedItems();
  const isSummaryPolled =
    summaryPollInterval(summary, isConsentWithdrawn) !== false;

  const retryList = useInfiniteQuery({
    ...collectionQueries.attention('RETRY', batchId),
    refetchInterval: ({ state }) =>
      state.data === undefined
        ? false
        : retryPollInterval(state.data, {
            isSummaryPolled,
            isWatching: jobs.length > 0,
            receivedAt: state.dataUpdatedAt,
            now: Date.now(),
          }),
  });
  const memoList = useInfiniteQuery(
    collectionQueries.attention('MEMO', batchId),
  );
  const retryAll = useRetryAllItems();
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();

  const retryData = retryList.data ?? NOT_RECEIVED;
  const retryItems = attentionItems(retryData);
  const retry = useLeavingCards(retryData, 'RETRY');
  const memo = useLeavingCards(memoList.data ?? NOT_RECEIVED, 'MEMO');

  const lists = [retryList, memoList];
  const isReady = lists.every(({ data }) => data !== undefined);
  const isEmpty = retry.count + memo.count === 0;
  // 마지막 카드가 흐려지는 동안에는 비었어도 그대로 그린다
  const isShown = isReady && (!isEmpty || retry.isFolding || memo.isFolding);
  // 비었으면 서버에서 다시 확인한 뒤에 떠난다 — 앞서 받은 0개나 방금 뺀 결과만 보고 떠나면 새로 생긴 것을 놓친다
  const isChecking = lists.some(({ isFetching }) => isFetching);
  const isCheckFailed = lists.some(({ isRefetchError }) => isRefetchError);
  const isResolved = isReady && isEmpty && !isChecking && !isCheckFailed;
  // 받아 둔 것 없이 실패했거나, 비었는데 다시 확인하지 못했다. 카드가 있으면 다시 받다 실패해도 그대로 둔다
  const isFailed =
    lists.some(isLoadFailure) ||
    (isReady && !isShown && !isChecking && isCheckFailed);

  const handleReload = () => {
    for (const { isError, refetch } of lists) if (isError) void refetch();
  };
  const handleSaved = ({ classification }: UpdateItemMemoResult) =>
    showToast(classification === 'STARTED' ? TOAST.classifying : TOAST.saved);
  // 다른 기기에서 지웠거나 이미 해결한 것이면 다시 써도 저장되지 않는다 — 다시 받아 목록에서 빠지게 한다
  const handleSaveFailed = () => {
    showToast(TOAST.saveFailed);
    void memoList.refetch();
  };
  const handleConsentRequired = () => setIsConsentDialogOpen(true);
  const handleRetryStarted = (itemId: number) =>
    watch({ itemIds: [itemId], isAll: false, unseenCount: 0, doneCount: 0 });
  // 한도 소진처럼 서버가 막은 실패는 알리지 않는다 — 다시 받아 바뀐 화면이 결과다
  const handleRetryFailed = (error: unknown) => {
    if (error instanceof Error) refetchMeOnConsentBlock(error);
    if (isConsentRequiredError(error)) handleConsentRequired();
    else if (shouldNotifyRetryFailure(error)) showToast(RETRY_FAILED_TOAST);
  };
  // 누르고 바로 상세로 가도 이어서 지켜보도록 `mutate` 콜백 대신 프로미스로 받는다(C-25)
  const handleRetryAll = async () => {
    const itemIds = retryItems
      .filter((item) => item.retry === 'AVAILABLE')
      .map(({ card }) => card.itemId);
    const retrying = retryAll.mutateAsyncOnce();
    if (retrying === undefined) return;
    try {
      const { acceptedCount } = await retrying;
      if (acceptedCount === 0) return;
      // [전체 다시 정리]는 이번에 담은 것만 보는 중에도 정리하지 못한 것 모두를 다시 정리한다(S-14).
      // 이 목록에 없는 것은 끝나도 알 수 없어, 목록에서 아직 이어 받지 않은 개수까지만 센다 — 세면 정리하지 못했다고 잘못 알린다
      const unseenCount = acceptedCount - itemIds.length;
      const unloadedCount = retry.count - retryItems.length;
      watch({
        itemIds,
        isAll: true,
        unseenCount: Math.max(
          0,
          batchId === null ? unseenCount : Math.min(unseenCount, unloadedCount),
        ),
        doneCount: 0,
      });
    } catch (error) {
      handleRetryFailed(error);
    }
  };

  return (
    <>
      <CollectionItemDetailHeader backHref={ROUTES.collection} />
      {isFailed && (
        <div className="flex flex-1 flex-col justify-center">
          <CollectionLoadError onRetry={handleReload} />
        </div>
      )}
      {!isFailed && !isShown && !isResolved && <LoadingStatus />}
      {isShown && (
        <>
          {/* 떠날 때는 0 으로 바꾸지 않고 마지막 개수를 둔다 (시안 모션 6889:13611) */}
          <AttentionHeading
            count={
              isEmpty
                ? retry.groupCount + memo.groupCount
                : retry.count + memo.count
            }
          />
          {/* 묶음 사이 간격을 묶음 아래 여백으로 둔다 — 접을 때 함께 준다. 마지막 묶음 여백만큼 도로 뺀다 */}
          <div className="px-20 pt-40 pb-24">
            <div className="-mb-40">
              {retry.groupCount > 0 && (
                <AttentionFold
                  unit="group"
                  leaving={retry.isFolding ? 'group' : null}
                >
                  <div className="pb-40">
                    <AttentionRetryGroup
                      count={retry.groupCount}
                      cards={retry.cards}
                      isConsentWithdrawn={isConsentWithdrawn}
                      onConsentRequired={handleConsentRequired}
                      onReasonOpen={() => setReason('RETRY')}
                      onRetryStarted={handleRetryStarted}
                      onRetryFailed={handleRetryFailed}
                      onRetryAll={handleRetryAll}
                      retryingIds={jobs.flatMap(({ itemIds }) => itemIds)}
                      isRetryingAll={
                        retryAll.isPending || jobs.some(({ isAll }) => isAll)
                      }
                      isRetryAllDisabled={
                        !retryList.hasNextPage &&
                        retryItems.every((item) => item.retry !== 'AVAILABLE')
                      }
                    />
                    <NextPageLoader query={retryList} />
                  </div>
                </AttentionFold>
              )}
              {memo.groupCount > 0 && (
                <AttentionFold
                  unit="group"
                  leaving={memo.isFolding ? 'group' : null}
                >
                  <div className="pb-40">
                    <AttentionMemoGroup
                      count={memo.groupCount}
                      cards={memo.cards}
                      isConsentWithdrawn={isConsentWithdrawn}
                      onConsentRequired={handleConsentRequired}
                      onReasonOpen={() => setReason('MEMO')}
                      onSaved={handleSaved}
                      onSaveFailed={handleSaveFailed}
                    />
                    <NextPageLoader query={memoList} />
                  </div>
                </AttentionFold>
              )}
            </div>
          </div>
        </>
      )}
      {isResolved && (
        <AttentionAllResolved
          isFading={isShown}
          isFromBatchResult={batchId !== null}
        />
      )}
      {/* 마지막 정보였으면 옮겨 간 컬렉션에서 "모두 확인했어요."만 띄운다 */}
      {toast !== null && (!isEmpty || isCheckFailed) && (
        <CollectionDetailToast
          key={toast.turn}
          toast={toast}
          onDone={() => setToast(null)}
        />
      )}
      {(['RETRY', 'MEMO'] as const).map((group) => (
        <AttentionReasonSheet
          key={group}
          group={group}
          open={reason === group}
          onClose={() => setReason(null)}
        />
      ))}
      <ConsentRequiredDialog
        open={isConsentDialogOpen}
        onOpenChange={setIsConsentDialogOpen}
      />
    </>
  );
}
