'use client';

import { useRouter } from 'next/navigation';

import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { RetryAction } from '@/components/retry-action/RetryAction';
import { CollectionRetryRemaining } from '@/features/collection/components/CollectionRetryRemaining';
import type { DetailRetryButton } from '@/features/collection/utils';
import { useRefetchMeOnConsentBlock } from '@/features/member/member-queries';
import { isConsentRequiredError } from '@/features/member/utils';
import { useRetryItem } from '@/lib/query/item-queries';
import { ROUTES } from '@/lib/routes';

interface CollectionItemRetryProps {
  itemId: number;
  state: DetailRetryButton;
  /** 카테고리가 없으면 다시 정리한 뒤 정리 전이 되어 상세를 닫고 가져오기 탭으로 간다 */
  hasCategory: boolean;
  consentWithdrawn: boolean;
  /** 동의가 없어 막혔을 때 — 상세가 안내 창을 띄운다 */
  onConsentRequired: () => void;
}

/**
 * 정리 실패 상세의 [다시 정리하기] (시안 Retry Action, PRD 4-1 정리 실패 표 · spec S-3 `retry`).
 * 누르면 I-3 — 보내는 동안과 카테고리 있는 저장물을 다시 정리하는 동안(`loading`)은 돌아가는 표시와 "분류 중".
 * 카테고리가 없는 저장물은 받아들여지면 정리 전이 된다 — 상세를 닫고 가져오기 탭 정리 상태 목록으로 간다(spec 컬렉션 6절 상세 6, PRD 4-1 (12/10)).
 * 정리 전 저장물은 상세에 들어갈 수 없어(spec#58) 뒤로 가기로 돌아오지 않게 기록을 바꾼다(`replace`, 저장물 삭제 뒤 이동과 같음).
 * ⚠️ 임시 문구: 다시 정리 중 이름은 시안 Retry Action loading 문구("분류 중")를 쓴다 — 가져오기 카드도 다시 정리하는 동안
 * "카테고리 분류 중"(디자인 답변)이라 맞췄다. 상세 다시 정리 중 시안이 오면 바꾼다.
 * ⚠️ C-25 예외: 실패하면 상세를 다시 받아 바뀐 상태(한도 소진 · 이미 다시 정리 중)를 그리고 따로 알리지 않는다 —
 * 가져오기 카드의 디자인 답변("카드가 바뀌는 것으로 결과를 알 수 있다")을 따랐다. 네트워크 실패처럼 상태가 그대로면 버튼만 다시 켜진다.
 * 동의를 철회한 동안은 다시 정리하지 않고 안내 창을 띄운다 — 버튼은 숨기지 않는다(COMMON-03). 모르고 보냈다가 403 이 와도 같다.
 * 남은 횟수는 따로 받는 한도(I-4)라, 받지 못해도 버튼은 쓸 수 있게 경계를 따로 둔다(C-63).
 */
export function CollectionItemRetry({
  itemId,
  state,
  hasCategory,
  consentWithdrawn,
  onConsentRequired,
}: CollectionItemRetryProps) {
  const router = useRouter();
  const retryItem = useRetryItem();
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const shown = retryItem.isPending ? 'loading' : state;
  const isLoading = shown === 'loading';

  const handleRetry = () => {
    if (consentWithdrawn) {
      onConsentRequired();
      return;
    }
    retryItem.mutate(itemId, {
      onSuccess: () => {
        if (!hasCategory) router.replace(ROUTES.import);
      },
      onError: (error) => {
        refetchMeOnConsentBlock(error);
        if (isConsentRequiredError(error)) onConsentRequired();
      },
    });
  };

  return (
    <RetryAction
      disabled={shown !== 'enabled'}
      aria-busy={isLoading}
      remaining={
        <QueryBoundary fallback={null} renderError={() => null}>
          <CollectionRetryRemaining />
        </QueryBoundary>
      }
      onClick={handleRetry}
    >
      {isLoading ? '분류 중' : '다시 정리하기'}
    </RetryAction>
  );
}
