'use client';

import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { RetryAction } from '@/components/retry-action/RetryAction';
import { CollectionRetryRemaining } from '@/features/collection/components/CollectionRetryRemaining';
import type { DetailRetryButton } from '@/features/collection/utils';
import { useRetryItem } from '@/features/import/import-queries';

interface CollectionItemRetryProps {
  itemId: number;
  state: DetailRetryButton;
}

/**
 * 정리 실패 상세의 [다시 정리하기] (시안 Retry Action, PRD 4-1 정리 실패 표 · spec S-3 `retry`).
 * 누르면 I-3 — 보내는 동안과 카테고리 있는 저장물을 다시 정리하는 동안(`loading`)은 돌아가는 표시와 "분류 중".
 * ⚠️ 임시 문구: 다시 정리 중 이름은 시안 Retry Action loading 문구("분류 중")를 쓴다 — 가져오기 카드도 다시 정리하는 동안
 * "카테고리 분류 중"(디자인 답변)이라 맞췄다. 상세 다시 정리 중 시안이 오면 바꾼다.
 * ⚠️ C-25 예외: 실패하면 상세를 다시 받아 바뀐 상태(한도 소진 · 이미 다시 정리 중)를 그리고 따로 알리지 않는다 —
 * 가져오기 카드의 디자인 답변("카드가 바뀌는 것으로 결과를 알 수 있다")을 따랐다. 네트워크 실패처럼 상태가 그대로면 버튼만 다시 켜진다.
 * 남은 횟수는 따로 받는 한도(I-4)라, 받지 못해도 버튼은 쓸 수 있게 경계를 따로 둔다(C-63).
 */
export function CollectionItemRetry({
  itemId,
  state,
}: CollectionItemRetryProps) {
  const retryItem = useRetryItem();
  const shown = retryItem.isPending ? 'loading' : state;
  const isLoading = shown === 'loading';

  return (
    <RetryAction
      disabled={shown !== 'enabled'}
      aria-busy={isLoading}
      remaining={
        <QueryBoundary fallback={null} renderError={() => null}>
          <CollectionRetryRemaining />
        </QueryBoundary>
      }
      onClick={() => retryItem.mutate(itemId)}
    >
      {isLoading ? '분류 중' : '다시 정리하기'}
    </RetryAction>
  );
}
