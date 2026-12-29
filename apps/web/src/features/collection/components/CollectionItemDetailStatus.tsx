'use client';

import { Button } from '@/components/button/Button';
import {
  detailStatus,
  type DetailToast,
  RETRY_FAILED_TOAST,
  shouldNotifyRetryFailure,
} from '@/features/collection/utils';
import { useRefetchMeOnConsentBlock } from '@/features/member/member-queries';
import { isConsentRequiredError } from '@/features/member/utils';
import type { ItemDetail } from '@/lib/api/get-item.schema';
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

  const handleRetry = () => {
    if (consentWithdrawn) {
      onConsentRequired();
      return;
    }
    retryItem.mutate(item.itemId, {
      onError: (error) => {
        refetchMeOnConsentBlock(error);
        if (isConsentRequiredError(error)) onConsentRequired();
        else if (shouldNotifyRetryFailure(error)) onNotify(RETRY_FAILED_TOAST);
      },
    });
  };

  if (status === 'RETRYABLE' || status === 'RETRYING') {
    const isRetrying = status === 'RETRYING';
    return (
      <div
        role="status"
        className="flex items-center justify-between gap-12 rounded-12 bg-gray-0 px-16 py-14 typo-label-1-normal-medium text-gray-700"
      >
        {isRetrying ? '정보를 정리하고 있어요.' : '정보를 정리하지 못했어요.'}
        <Button
          variant="outlined"
          size="small"
          disabled={isRetrying}
          aria-label={isRetrying ? '정리 중' : undefined}
          onClick={handleRetry}
          // ⚠️ C-56 예외: 로딩으로 바뀌어도 버튼 폭이 그대로이게 시안 폭 104px 로 둔다. 바탕은 꺼져도 흰색이다
          className="w-[104px] disabled:bg-white"
        >
          {isRetrying ? (
            <span
              aria-hidden="true"
              className="size-dimension-16 animate-spin rounded-full border-2 border-gray-700 border-l-transparent motion-reduce:animate-none"
            />
          ) : (
            '다시 정리하기'
          )}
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
          <span
            aria-hidden="true"
            className="size-dimension-14 shrink-0 animate-spin rounded-full border-2 border-gray-200 border-b-secondary-500 motion-reduce:animate-none"
          />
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
