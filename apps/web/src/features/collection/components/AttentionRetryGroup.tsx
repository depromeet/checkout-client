'use client';

import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/button/Button';
import { AttentionGroupHeader } from '@/features/collection/components/AttentionGroupHeader';
import { AttentionRetryCard } from '@/features/collection/components/AttentionRetryCard';
import { retryRemainingLabel } from '@/features/collection/utils';
import type { AttentionItem } from '@/lib/api/get-attention-items.schema';
import { itemQueries } from '@/lib/query/item-queries';
import { isLimitUsedUp } from '@/lib/query/utils';

interface AttentionRetryGroupProps {
  /** 묶음 전체 개수 — 아직 이어 받지 않은 것도 센다 */
  count: number;
  items: AttentionItem[];
  now: Date;
  isConsentWithdrawn: boolean;
  onConsentRequired: () => void;
  onRetryFailed: () => void;
  onRetryAll: () => void;
  /** 모두 다시 정리하기를 보내는 중이거나, 지금 다시 정리할 수 있는 것이 없다 */
  isRetryAllDisabled: boolean;
}

/** "정리하지 못했어요" 묶음 — 일시적 오류나 하루 한도로 정리에 실패한 것 (IMPORT-03 · IMPORT-04, 시안 5804:26961 · 5804:26890) */
export function AttentionRetryGroup({
  count,
  items,
  now,
  isConsentWithdrawn,
  onConsentRequired,
  onRetryFailed,
  onRetryAll,
  isRetryAllDisabled,
}: AttentionRetryGroupProps) {
  // 남은 횟수는 보조 조회다 — 받기 전이나 실패하면 횟수만 비우고 다시 정리는 그대로 쓴다. 정말 다 썼으면 서버가 막는다(C-17)
  const { data: limits } = useQuery(itemQueries.limits());
  const isUsedUp = limits !== undefined && isLimitUsedUp(limits.retry);

  return (
    <section className="flex flex-col gap-16">
      <AttentionGroupHeader
        title="정리하지 못했어요"
        count={count}
        reasonTitle="왜 다시 정리해야 하나요?"
      >
        일시적인 오류로 링크 내용을 읽지 못했어요. 다시 정리하면 내용을 읽고
        알맞은 카테고리에 넣어 드릴게요. 하루에 5번까지 할 수 있어요.
      </AttentionGroupHeader>
      <div className="flex flex-col gap-12">
        {isUsedUp ? (
          <p className="typo-label-1-normal-regular text-gray-500">
            오늘 횟수를 모두 썼어요. 내일 다시 정리할 수 있어요
          </p>
        ) : (
          <div className="flex items-center justify-between gap-12">
            <p className="typo-label-1-normal-regular text-gray-500">
              {limits === undefined ? null : retryRemainingLabel(limits.retry)}
            </p>
            <Button
              variant="outlined"
              size="small"
              disabled={isRetryAllDisabled}
              onClick={isConsentWithdrawn ? onConsentRequired : onRetryAll}
            >
              전체 다시 정리
            </Button>
          </div>
        )}
        <ul className="flex flex-col gap-16">
          {items.map((item) => (
            <li key={item.card.itemId}>
              <AttentionRetryCard
                item={item}
                now={now}
                isRetryLimitUsedUp={isUsedUp}
                isConsentWithdrawn={isConsentWithdrawn}
                onConsentRequired={onConsentRequired}
                onRetryFailed={onRetryFailed}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
