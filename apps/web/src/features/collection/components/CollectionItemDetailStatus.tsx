'use client';

import { Button } from '@/components/button/Button';
import { ButtonSpinner } from '@/features/collection/components/ButtonSpinner';
import {
  detailStatus,
  type DetailToast,
  RETRY_FAILED_TOAST,
  shouldNotifyRetryFailure,
} from '@/features/collection/utils';
import { useRefetchMeOnConsentBlock } from '@/features/member/member-queries';
import { isConsentRequiredError } from '@/features/member/utils';
import type { ItemDetail } from '@/lib/api/get-item.schema';
import { cn } from '@/lib/cn';
import { useRetryItem } from '@/lib/query/item-queries';

interface CollectionItemDetailStatusProps {
  item: ItemDetail;
  /** 동의를 철회했으면 [다시 정리하기]를 누르면 안내 창 (COMMON-03) */
  consentWithdrawn: boolean;
  onConsentRequired: () => void;
  onNotify: (toast: DetailToast) => void;
}

/**
 * 상세 제목 아래의 정리 상태 안내 (PRD 4-1 화면 상태, 시안 5804:27748). 무엇을 보일지는 `detailStatus` 가 정한다.
 * 바뀌면 `role="status"` 로 읽힌다.
 * [다시 정리하기] 요청이 실패하면 토스트로 알리고 안내와 버튼은 그대로 둔다. 한도 소진처럼 서버가 막은 실패는
 * 상세를 다시 받아 바뀐 상태로 보여 준다 (PRD 4-3 예외, `shouldNotifyRetryFailure`)
 */
export function CollectionItemDetailStatus({
  item,
  consentWithdrawn,
  onConsentRequired,
  onNotify,
}: CollectionItemDetailStatusProps) {
  const retryItem = useRetryItem();
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const status = retryItem.isPending ? 'RETRYING' : detailStatus(item);
  if (status === null) return null;

  // 누르고 바로 나갔다 와도 실패를 알리도록 `mutate` 콜백 대신 프로미스로 받는다(C-25)
  const handleRetry = async () => {
    if (consentWithdrawn) {
      onConsentRequired();
      return;
    }
    const retrying = retryItem.mutateAsyncOnce(item.itemId);
    if (retrying === undefined) return;
    try {
      await retrying;
    } catch (error) {
      if (error instanceof Error) refetchMeOnConsentBlock(error);
      if (isConsentRequiredError(error)) onConsentRequired();
      else if (shouldNotifyRetryFailure(error)) onNotify(RETRY_FAILED_TOAST);
    }
  };

  if (status === 'RETRYABLE' || status === 'RETRYING') {
    const isRetrying = status === 'RETRYING';
    return (
      <div
        role="status"
        className="flex items-center justify-between gap-8 rounded-12 bg-gray-0 px-16 py-14 typo-label-1-normal-medium text-gray-700"
      >
        {isRetrying ? '정보를 정리하고 있어요.' : '정보를 정리하지 못했어요.'}
        <Button
          variant="outlined"
          size="small"
          disabled={isRetrying}
          aria-busy={isRetrying}
          aria-label={isRetrying ? '정리 중' : undefined}
          onClick={handleRetry}
          // 기다리는 동안에는 꺼진 색으로 바꾸지 않는다 — 글자만 로딩 표시로 바뀐다 (시안 Button State=Loading)
          className="disabled:bg-white disabled:text-gray-700"
        >
          {/* 로딩으로 바뀌어도 버튼 폭이 그대로이게 글자 자리를 남긴다 */}
          <span className="grid place-items-center *:col-start-1 *:row-start-1">
            <span className={cn(isRetrying && 'invisible')}>다시 정리하기</span>
            {isRetrying && <ButtonSpinner size={16} />}
          </span>
        </Button>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex items-center gap-8 rounded-12 bg-gray-0 px-16 py-12 typo-label-1-normal-medium text-gray-700"
    >
      {status === 'CLASSIFYING' && (
        <>
          {/* 시안 `Spinner` 14 (5804:27678) — 그림은 공용 `LoadingIndicator` 와 같고 색이 다르다 */}
          <svg
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 14 14"
            fill="none"
            strokeWidth="2"
            className="size-dimension-14 shrink-0 animate-spin motion-reduce:animate-none"
          >
            <circle cx="7" cy="7" r="6" className="stroke-gray-200" />
            <path
              d="M8.04189 12.9088C6.79406 13.1289 5.50861 12.9482 4.36977 12.3928C3.23093 11.8373 2.29717 10.9356 1.70231 9.81683"
              strokeLinecap="round"
              className="stroke-secondary-500"
            />
          </svg>
          메모로 카테고리를 분류하고 있어요.
        </>
      )}
      {status === 'RETRY_TOMORROW' &&
        '정리 한도를 초과해 내일 시도할 수 있어요.'}
      {status === 'MEMO_NEEDED' && (
        <span className="flex flex-col gap-4">
          <span>
            {item.itemType === 'IMAGE'
              ? '내용을 읽지 못한 이미지예요.'
              : '내용을 읽지 못한 링크예요.'}
          </span>
          <span className="typo-label-2-regular text-gray-500">
            메모를 남기면 채팅에서 찾을 수 있어요.
          </span>
        </span>
      )}
    </div>
  );
}
