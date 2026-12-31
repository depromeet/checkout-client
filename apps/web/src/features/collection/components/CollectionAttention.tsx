'use client';

/**
 * 확인이 필요한 정보 두 묶음 — "정리하지 못했어요"와 "메모가 필요해요" (PRD 4-1, 시안 5804:26956).
 * 묶음마다 따로 이어 불러온다. 없는 묶음은 그리지 않고, 둘 다 비면 컬렉션으로 옮긴다.
 * 다시 정리한 결과는 현황의 정리 중인 개수로 안다 — 바뀌면 두 묶음을 다시 받는다(`useSyncOrganizedItems`).
 * 이 화면에서 다시 정리한 것은 끝나면 토스트로 알리고, 정리된 카드는 접어서 뺀다(`useLeavingCards`).
 */
import { useState } from 'react';

import {
  usePrefetchInfiniteQuery,
  useQuery,
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from '@tanstack/react-query';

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
import { AttentionRetryGroup } from '@/features/collection/components/AttentionRetryGroup';
import { CollectionDetailToast } from '@/features/collection/components/CollectionDetailToast';
import { NextPageLoader } from '@/features/collection/components/NextPageLoader';
import { useKoreaCalendarDay } from '@/features/collection/useKoreaCalendarDay';
import { useLeavingCards } from '@/features/collection/useLeavingCards';
import {
  attentionItems,
  type DetailToast,
  isRetryJobSettled,
  RETRY_FAILED_TOAST,
  type RetryJob,
  retryOutcome,
  retryOutcomeToast,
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
import { attentionGroupCount } from '@/lib/query/collection-cache';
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

interface ShownToast extends DetailToast {
  /** 같은 결과가 이어져도 처음부터 다시 세도록 띄운 차례를 쥔다 */
  turn: number;
}

export function CollectionAttention() {
  // 첫 묶음을 기다리는 동안 둘째 묶음도 같이 받는다 — 한 컴포넌트의 suspense 조회는 차례로 돈다(C-17)
  usePrefetchInfiniteQuery(collectionQueries.attention('MEMO'));
  const retryList = useSuspenseInfiniteQuery(
    collectionQueries.attention('RETRY'),
  );
  const memoList = useSuspenseInfiniteQuery(
    collectionQueries.attention('MEMO'),
  );

  // 내 정보는 화면 입구(MemberGate)가 받아 두어 기다리지 않는다
  const { data: me } = useSuspenseQuery(memberQueries.me());
  const isConsentWithdrawn = isAiConsentWithdrawn(me);
  // 정리 중인 개수를 보려고 받는다. 받지 못해도 이 화면은 그대로 쓴다
  const { data: summary } = useQuery({
    ...collectionQueries.summary(),
    refetchInterval: ({ state }) =>
      summaryPollInterval(state.data, isConsentWithdrawn),
  });
  useSyncOrganizedItems();

  const now = useKoreaCalendarDay();
  const retryAll = useRetryAllItems();
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const [toast, setToast] = useState<ShownToast | null>(null);
  const [isConsentDialogOpen, setIsConsentDialogOpen] = useState(false);
  const [retryJobs, setRetryJobs] = useState<RetryJob[]>([]);
  // 다른 화면에 갔다 돌아오면 떠 있던 토스트 · 창은 닫혀 있다(#170). 다시 정리한 결과도 이 화면을 보고 있을 때만 알린다
  useCloseOnHide(() => {
    setToast(null);
    setIsConsentDialogOpen(false);
    setRetryJobs([]);
  });

  const retryItems = attentionItems(retryList.data);
  const retryCount = attentionGroupCount(retryList.data, 'RETRY');
  const isEmpty = retryCount + attentionGroupCount(memoList.data, 'MEMO') === 0;
  const retry = useLeavingCards(retryList.data, 'RETRY');
  const memo = useLeavingCards(memoList.data, 'MEMO');

  const showToast = (next: DetailToast) =>
    setToast((current) => ({
      ...next,
      turn: current === null ? 1 : current.turn + 1,
    }));

  // 다시 정리한 것이 모두 끝난 목록을 받은 그 자리에서 알린다. 다시 받는 중이면 옛 목록이라 기다린다
  const settledJobs = retryList.isFetching
    ? []
    : retryJobs.filter((job) =>
        isRetryJobSettled(
          job,
          retryItems,
          summary === undefined ? 0 : summary.inProgressCount,
        ),
      );
  if (settledJobs.length > 0) {
    setRetryJobs(retryJobs.filter((job) => !settledJobs.includes(job)));
    showToast(
      retryOutcomeToast(retryOutcome(settledJobs, retryItems, retryCount)),
    );
  }

  // 비었으면 서버에서 다시 확인한 뒤에 떠난다 — 앞서 받은 0개나 방금 뺀 결과만 보고 떠나면 새로 생긴 것을 놓친다.
  // 마지막 카드가 접힌 뒤에 떠난다
  if (isEmpty && retry.cards.length + memo.cards.length === 0)
    return retryList.isFetching || memoList.isFetching ? (
      <LoadingStatus />
    ) : (
      <AttentionAllResolved />
    );

  const handleSaved = ({ classification }: UpdateItemMemoResult) =>
    showToast(classification === 'STARTED' ? TOAST.classifying : TOAST.saved);
  const handleConsentRequired = () => setIsConsentDialogOpen(true);
  const handleRetryStarted = (itemId: number) =>
    setRetryJobs((jobs) => [
      ...jobs,
      {
        itemIds: [itemId],
        isAll: false,
        unseenCount: 0,
        countBefore: retryCount,
      },
    ]);
  const handleRetryFailed = () => showToast(RETRY_FAILED_TOAST);
  const handleRetryAll = () => {
    const itemIds = retryItems
      .filter((item) => item.retry === 'AVAILABLE')
      .map(({ card }) => card.itemId);
    retryAll.mutate(undefined, {
      onSuccess: ({ acceptedCount }) => {
        if (acceptedCount === 0) return;
        setRetryJobs((jobs) => [
          ...jobs,
          {
            itemIds,
            isAll: true,
            unseenCount: Math.max(0, acceptedCount - itemIds.length),
            countBefore: retryCount,
          },
        ]);
      },
      onError: (error) => {
        refetchMeOnConsentBlock(error);
        if (isConsentRequiredError(error)) handleConsentRequired();
        else if (shouldNotifyRetryFailure(error)) handleRetryFailed();
      },
    });
  };

  return (
    <>
      <AttentionHeading count={retry.count + memo.count} />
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
                  now={now}
                  isConsentWithdrawn={isConsentWithdrawn}
                  onConsentRequired={handleConsentRequired}
                  onRetryStarted={handleRetryStarted}
                  onRetryFailed={handleRetryFailed}
                  onRetryAll={handleRetryAll}
                  isRetryingAll={
                    retryAll.isPending || retryJobs.some(({ isAll }) => isAll)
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
                  now={now}
                  isConsentWithdrawn={isConsentWithdrawn}
                  onConsentRequired={handleConsentRequired}
                  onSaved={handleSaved}
                  onSaveFailed={() => showToast(TOAST.saveFailed)}
                />
                <NextPageLoader query={memoList} />
              </div>
            </AttentionFold>
          )}
        </div>
      </div>
      {/* 마지막 정보였으면 옮겨 간 컬렉션에서 "모두 확인했어요."만 띄운다 */}
      {toast !== null && !isEmpty && (
        <CollectionDetailToast
          key={toast.turn}
          toast={toast}
          onDone={() => setToast(null)}
        />
      )}
      <ConsentRequiredDialog
        open={isConsentDialogOpen}
        onOpenChange={setIsConsentDialogOpen}
      />
    </>
  );
}
