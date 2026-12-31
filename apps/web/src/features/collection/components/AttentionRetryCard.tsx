'use client';

import { Button } from '@/components/button/Button';
import { ArrowsClockwiseIcon } from '@/components/icons/ArrowsClockwiseIcon';
import { AttentionCard } from '@/features/collection/components/AttentionCard';
import { ButtonSpinner } from '@/features/collection/components/ButtonSpinner';
import { attentionRetryButton } from '@/features/collection/utils';
import type { AttentionItem } from '@/lib/api/get-attention-items.schema';
import { useRetryItem } from '@/lib/query/item-queries';

interface AttentionRetryCardProps {
  item: AttentionItem;
  now: Date;
  /** 다시 정리를 받아들여 끝나기를 기다린다 — 목록을 다시 받지 못해 옛 값이어도 다시 누르지 못하게 한다 */
  isRetrying: boolean;
  /** 오늘 다시 정리 횟수를 다 썼다 — 버튼을 숨긴다 */
  isRetryLimitUsedUp: boolean;
  isConsentWithdrawn: boolean;
  /** 동의가 없어 막혔을 때 — 화면이 안내 창을 띄운다 */
  onConsentRequired: () => void;
  /** 서버가 받아들였다 — 화면이 끝날 때까지 지켜보고 결과를 알린다 */
  onRetryStarted: (itemId: number) => void;
  /** 요청이 실패했을 때 — 화면이 토스트나 안내 창으로 알린다 */
  onRetryFailed: (error: unknown) => void;
}

/**
 * "정리하지 못했어요" 카드 (IMPORT-03, 시안 5804:26971).
 * 동의를 철회한 동안은 버튼을 숨기지 않고 누르면 안내 창을 띄운다 (COMMON-03)
 */
export function AttentionRetryCard({
  item,
  now,
  isRetrying,
  isRetryLimitUsedUp,
  isConsentWithdrawn,
  onConsentRequired,
  onRetryStarted,
  onRetryFailed,
}: AttentionRetryCardProps) {
  const retryItem = useRetryItem();
  const button =
    retryItem.isPending || isRetrying
      ? 'loading'
      : attentionRetryButton(item.retry, isRetryLimitUsedUp);
  const isLoading = button === 'loading';

  // 누르고 바로 상세로 가도 이어서 지켜보도록 `mutate` 콜백 대신 프로미스로 받는다(C-25)
  const handleRetry = async () => {
    if (isConsentWithdrawn) {
      onConsentRequired();
      return;
    }
    const { itemId } = item.card;
    const retrying = retryItem.mutateAsyncOnce(itemId);
    if (retrying === undefined) return;
    try {
      await retrying;
      onRetryStarted(itemId);
    } catch (error) {
      onRetryFailed(error);
    }
  };

  return (
    <AttentionCard card={item.card} now={now}>
      {button === 'hidden' ? null : (
        <Button
          variant="primary-tonal"
          size="medium"
          disabled={isLoading}
          aria-busy={isLoading}
          aria-label={isLoading ? '정리 중' : undefined}
          onClick={handleRetry}
          // 기다리는 동안에는 꺼진 색으로 바꾸지 않는다 — 글자만 로딩 표시로 바뀐다 (시안 Button State=Loading)
          className="w-full disabled:bg-primary-50 disabled:text-primary-500"
        >
          {isLoading ? (
            <ButtonSpinner size={20} />
          ) : (
            <>
              <ArrowsClockwiseIcon className="size-dimension-16" />
              다시 정리하기
            </>
          )}
        </Button>
      )}
    </AttentionCard>
  );
}
