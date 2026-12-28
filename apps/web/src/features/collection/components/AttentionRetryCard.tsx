'use client';

import { Button } from '@/components/button/Button';
import { ArrowsClockwiseIcon } from '@/components/icons/ArrowsClockwiseIcon';
import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';
import type { AttentionItem } from '@/features/collection/api/get-attention-items.schema';
import { AttentionCard } from '@/features/collection/components/AttentionCard';
import { attentionRetryButton } from '@/features/collection/utils';
import { useRefetchMeOnConsentBlock } from '@/features/member/member-queries';
import { isConsentRequiredError } from '@/features/member/utils';
import { useRetryItem } from '@/lib/query/item-queries';

interface AttentionRetryCardProps {
  item: AttentionItem;
  now: Date;
  /** 오늘 다시 정리 횟수를 다 썼다 — 버튼을 숨긴다 */
  isRetryLimitUsedUp: boolean;
  isConsentWithdrawn: boolean;
  /** 동의가 없어 막혔을 때 — 화면이 안내 창을 띄운다 */
  onConsentRequired: () => void;
}

/**
 * "정리하지 못했어요" 카드 (IMPORT-03, 시안 5804:26971).
 * ⚠️ C-25 예외: 실패하면 따로 알리지 않는다 — 한도와 카드를 다시 받아 바뀐 모양이 결과다 (PRD 4-3 예외 "[다시 정리하기] 요청 실패").
 * 동의를 철회한 동안은 버튼을 숨기지 않고 누르면 안내 창을 띄운다 (COMMON-03)
 */
export function AttentionRetryCard({
  item,
  now,
  isRetryLimitUsedUp,
  isConsentWithdrawn,
  onConsentRequired,
}: AttentionRetryCardProps) {
  const retryItem = useRetryItem();
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const button = retryItem.isPending
    ? 'loading'
    : attentionRetryButton(item.retry, isRetryLimitUsedUp);
  const isLoading = button === 'loading';

  const handleRetry = () => {
    if (isConsentWithdrawn) {
      onConsentRequired();
      return;
    }
    retryItem.mutate(item.card.itemId, {
      onError: (error) => {
        refetchMeOnConsentBlock(error);
        if (isConsentRequiredError(error)) onConsentRequired();
      },
    });
  };

  return (
    <AttentionCard card={item.card} now={now}>
      {button === 'hidden' ? null : (
        <Button
          variant="primary-tonal"
          size="medium"
          disabled={isLoading}
          aria-busy={isLoading}
          onClick={handleRetry}
          className="w-full"
        >
          {isLoading ? (
            <LoadingIndicator />
          ) : (
            <ArrowsClockwiseIcon className="size-dimension-16" />
          )}
          {isLoading ? '정리 중' : '다시 정리하기'}
        </Button>
      )}
    </AttentionCard>
  );
}
