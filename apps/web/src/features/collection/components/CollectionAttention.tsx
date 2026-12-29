'use client';

/**
 * 확인이 필요한 정보 두 묶음 — "정리하지 못했어요"와 "메모가 필요해요" (PRD 4-1, 시안 5804:26956).
 * 묶음마다 따로 이어 불러온다. 없는 묶음은 그리지 않고, 둘 다 비면 컬렉션으로 옮긴다.
 * 다시 정리한 결과는 현황의 정리 중인 개수로 안다 — 바뀌면 두 묶음을 다시 받는다(`useSyncOrganizedItems`).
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
import { AttentionHeading } from '@/features/collection/components/AttentionHeading';
import { AttentionMemoGroup } from '@/features/collection/components/AttentionMemoGroup';
import { AttentionRetryGroup } from '@/features/collection/components/AttentionRetryGroup';
import { CollectionDetailToast } from '@/features/collection/components/CollectionDetailToast';
import { NextPageLoader } from '@/features/collection/components/NextPageLoader';
import { useKoreaCalendarDay } from '@/features/collection/useKoreaCalendarDay';
import {
  type DetailToast,
  RETRY_FAILED_TOAST,
  shouldNotifyRetryFailure,
  summaryPollInterval,
} from '@/features/collection/utils';
import { AiReagreeDialog } from '@/features/consent/components/AiReagreeDialog';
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
  retryFailed: RETRY_FAILED_TOAST,
} as const satisfies Record<string, DetailToast>;

interface ShownToast {
  kind: keyof typeof TOAST;
  /** 같은 결과가 이어져도 처음부터 다시 세도록 띄운 차례를 쥔다 */
  turn: number;
}

/** 막은 버튼을 누르면 안내 창, 거기서 [다시 동의하기]를 누르면 다시 동의 확인 창 (COMMON-03) */
type ConsentDialog = 'required' | 'reagree';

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
  useQuery({
    ...collectionQueries.summary(),
    refetchInterval: ({ state }) =>
      summaryPollInterval(state.data, isConsentWithdrawn),
  });
  useSyncOrganizedItems();

  const now = useKoreaCalendarDay();
  const retryAll = useRetryAllItems();
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const [toast, setToast] = useState<ShownToast | null>(null);
  const [consentDialog, setConsentDialog] = useState<ConsentDialog | null>(
    null,
  );
  // 다른 화면에 갔다 돌아오면 떠 있던 토스트 · 창은 닫혀 있다(#170)
  useCloseOnHide(() => {
    setToast(null);
    setConsentDialog(null);
  });

  const retryCount = attentionGroupCount(retryList.data, 'RETRY');
  const memoCount = attentionGroupCount(memoList.data, 'MEMO');
  const retryItems = retryList.data.pages.flatMap((page) => page.items);

  // 비었으면 서버에서 다시 확인한 뒤에 떠난다 — 앞서 받은 0개나 방금 뺀 결과만 보고 떠나면 새로 생긴 것을 놓친다
  if (retryCount + memoCount === 0)
    return retryList.isFetching || memoList.isFetching ? (
      <LoadingStatus />
    ) : (
      <AttentionAllResolved />
    );

  const showToast = (kind: ShownToast['kind']) =>
    setToast((current) => ({
      kind,
      turn: current === null ? 1 : current.turn + 1,
    }));
  const handleSaved = ({ classification }: UpdateItemMemoResult) =>
    showToast(classification === 'STARTED' ? 'classifying' : 'saved');
  const handleConsentRequired = () => setConsentDialog('required');
  const handleConsentDialogChange = (open: boolean) => {
    if (!open) setConsentDialog(null);
  };
  const handleRetryFailed = () => showToast('retryFailed');
  const handleRetryAll = () =>
    retryAll.mutate(undefined, {
      onError: (error) => {
        refetchMeOnConsentBlock(error);
        if (isConsentRequiredError(error)) handleConsentRequired();
        else if (shouldNotifyRetryFailure(error)) handleRetryFailed();
      },
    });

  return (
    <>
      <AttentionHeading count={retryCount + memoCount} />
      <div className="flex flex-col gap-40 px-20 pt-40 pb-24">
        {retryCount > 0 && (
          <div>
            <AttentionRetryGroup
              count={retryCount}
              items={retryItems}
              now={now}
              isConsentWithdrawn={isConsentWithdrawn}
              onConsentRequired={handleConsentRequired}
              onRetryFailed={handleRetryFailed}
              onRetryAll={handleRetryAll}
              isRetryAllDisabled={
                retryAll.isPending ||
                (!retryList.hasNextPage &&
                  retryItems.every(({ retry }) => retry !== 'AVAILABLE'))
              }
            />
            <NextPageLoader query={retryList} />
          </div>
        )}
        {memoCount > 0 && (
          <div>
            <AttentionMemoGroup
              count={memoCount}
              items={memoList.data.pages.flatMap((page) => page.items)}
              now={now}
              isConsentWithdrawn={isConsentWithdrawn}
              onConsentRequired={handleConsentRequired}
              onSaved={handleSaved}
              onSaveFailed={() => showToast('saveFailed')}
            />
            <NextPageLoader query={memoList} />
          </div>
        )}
      </div>
      {toast !== null && (
        <CollectionDetailToast
          key={toast.turn}
          toast={TOAST[toast.kind]}
          onDone={() => setToast(null)}
        />
      )}
      <ConsentRequiredDialog
        open={consentDialog === 'required'}
        onOpenChange={handleConsentDialogChange}
        onReagree={() => setConsentDialog('reagree')}
      />
      <AiReagreeDialog
        open={consentDialog === 'reagree'}
        onOpenChange={handleConsentDialogChange}
      />
    </>
  );
}
