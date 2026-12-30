import type { UpdateItemMemoResult } from '@/features/collection/api/update-item-memo.schema';
import { AttentionFold } from '@/features/collection/components/AttentionFold';
import { AttentionGroupHeader } from '@/features/collection/components/AttentionGroupHeader';
import { AttentionMemoCard } from '@/features/collection/components/AttentionMemoCard';
import type { ShownCard } from '@/features/collection/utils';

interface AttentionMemoGroupProps {
  /** 묶음 전체 개수 — 아직 이어 받지 않은 것도 센다 */
  count: number;
  cards: ShownCard[];
  now: Date;
  isConsentWithdrawn: boolean;
  onConsentRequired: () => void;
  onSaved: (result: UpdateItemMemoResult) => void;
  onSaveFailed: () => void;
}

/** "메모가 필요해요" 묶음 — 내용을 읽을 수 없는데 메모가 없는 것 (PRD 4-1, 시안 5804:26997) */
export function AttentionMemoGroup({
  count,
  cards,
  now,
  isConsentWithdrawn,
  onConsentRequired,
  onSaved,
  onSaveFailed,
}: AttentionMemoGroupProps) {
  return (
    <section className="flex flex-col gap-16">
      <AttentionGroupHeader
        title="메모가 필요해요"
        count={count}
        reasonTitle="왜 메모가 필요한가요?"
      >
        로그인이 필요하거나 공개되지 않은 링크처럼, 내용을 읽을 수 없는
        링크예요. 어떤 내용인지 한 줄만 적어 두면 채팅에서 그 메모로 찾아
        드릴게요.
      </AttentionGroupHeader>
      {/* 카드 사이 간격을 카드 아래 여백으로 두는 까닭은 `AttentionRetryGroup` 과 같다 */}
      <ul className="-mb-16">
        {cards.map(({ item, leaving }) => (
          <li key={item.card.itemId} inert={leaving !== null}>
            <AttentionFold size="card" isFolding={leaving === 'folding'}>
              <div className="pb-16">
                <AttentionMemoCard
                  item={item}
                  now={now}
                  isLeaving={leaving !== null}
                  isConsentWithdrawn={isConsentWithdrawn}
                  onConsentRequired={onConsentRequired}
                  onSaved={onSaved}
                  onSaveFailed={onSaveFailed}
                />
              </div>
            </AttentionFold>
          </li>
        ))}
      </ul>
    </section>
  );
}
