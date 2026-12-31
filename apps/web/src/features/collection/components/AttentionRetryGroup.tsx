'use client';

import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/button/Button';
import { AttentionFold } from '@/features/collection/components/AttentionFold';
import { AttentionGroupHeader } from '@/features/collection/components/AttentionGroupHeader';
import { AttentionRetryCard } from '@/features/collection/components/AttentionRetryCard';
import { ButtonSpinner } from '@/features/collection/components/ButtonSpinner';
import {
  retryRemainingLabel,
  type ShownCard,
} from '@/features/collection/utils';
import { cn } from '@/lib/cn';
import { itemQueries } from '@/lib/query/item-queries';
import { isLimitUsedUp } from '@/lib/query/utils';

interface AttentionRetryGroupProps {
  /** 묶음 전체 개수 — 아직 이어 받지 않은 것도 센다 */
  count: number;
  cards: ShownCard[];
  now: Date;
  isConsentWithdrawn: boolean;
  onConsentRequired: () => void;
  onReasonOpen: () => void;
  onRetryStarted: (itemId: number) => void;
  onRetryFailed: (error: unknown) => void;
  onRetryAll: () => void;
  /** 다시 정리를 받아들여 끝나기를 기다리는 저장물 */
  retryingIds: number[];
  /** 모두 다시 정리하기로 보낸 것이 아직 끝나지 않았다 */
  isRetryingAll: boolean;
  /** 지금 다시 정리할 수 있는 것이 없다 */
  isRetryAllDisabled: boolean;
}

/** "정리하지 못했어요" 묶음 — 일시적 오류나 하루 한도로 정리에 실패한 것 (IMPORT-03 · IMPORT-04, 시안 5804:26961 · 5804:26890) */
export function AttentionRetryGroup({
  count,
  cards,
  now,
  isConsentWithdrawn,
  onConsentRequired,
  onReasonOpen,
  onRetryStarted,
  onRetryFailed,
  onRetryAll,
  retryingIds,
  isRetryingAll,
  isRetryAllDisabled,
}: AttentionRetryGroupProps) {
  // 남은 횟수는 보조 조회다 — 받기 전이나 실패하면 횟수만 비우고 다시 정리는 그대로 쓴다. 정말 다 썼으면 서버가 막는다(C-17)
  const { data: limits } = useQuery(itemQueries.limits());
  const isUsedUp = limits !== undefined && isLimitUsedUp(limits.retry);

  return (
    <section className="flex flex-col gap-16">
      <AttentionGroupHeader
        group="RETRY"
        count={count}
        onReasonOpen={onReasonOpen}
      />
      <div className="flex flex-col gap-12">
        <div className="flex items-center justify-between gap-12">
          <p className="typo-label-1-normal-medium text-gray-500">
            {isUsedUp
              ? '오늘 횟수를 모두 썼어요. 내일 다시 정리할 수 있어요'
              : limits !== undefined && retryRemainingLabel(limits.retry)}
          </p>
          {/* 마지막 횟수로 모두 다시 정리하는 동안에는 끝날 때까지 로딩 표시를 둔다 */}
          {(!isUsedUp || isRetryingAll) && (
            <Button
              variant="outlined"
              size="small"
              disabled={isRetryingAll || isRetryAllDisabled}
              aria-busy={isRetryingAll}
              aria-label={isRetryingAll ? '전체 정리 중' : undefined}
              onClick={isConsentWithdrawn ? onConsentRequired : onRetryAll}
              // 기다리는 동안에는 꺼진 색으로 바꾸지 않는다 (시안 Button State=Loading)
              className={cn(isRetryingAll && 'disabled:text-gray-700')}
            >
              {/* 로딩으로 바뀌어도 버튼 폭이 그대로이게 글자 자리를 남긴다 */}
              <span className="grid place-items-center *:col-start-1 *:row-start-1">
                <span className={cn(isRetryingAll && 'invisible')}>
                  전체 다시 정리
                </span>
                {isRetryingAll && <ButtonSpinner size={16} />}
              </span>
            </Button>
          )}
        </div>
        {/* 카드 사이 간격을 카드 아래 여백으로 둔다 — 접을 때 함께 줄어 끝에서 튀지 않게. 마지막 카드 여백만큼 도로 뺀다 */}
        <ul className="-mb-16">
          {cards.map(({ item, leaving }, order) => (
            <li key={item.card.itemId}>
              <AttentionFold unit="card" leaving={leaving} order={order}>
                <div className="pb-16">
                  <AttentionRetryCard
                    item={item}
                    now={now}
                    isRetrying={retryingIds.includes(item.card.itemId)}
                    isRetryLimitUsedUp={isUsedUp}
                    isConsentWithdrawn={isConsentWithdrawn}
                    onConsentRequired={onConsentRequired}
                    onRetryStarted={onRetryStarted}
                    onRetryFailed={onRetryFailed}
                  />
                </div>
              </AttentionFold>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
