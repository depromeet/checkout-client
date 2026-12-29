import type { UpdateItemMemoResult } from '@/features/collection/api/update-item-memo.schema';
import { AttentionGroupHeader } from '@/features/collection/components/AttentionGroupHeader';
import { AttentionMemoCard } from '@/features/collection/components/AttentionMemoCard';
import type { AttentionItem } from '@/lib/api/get-attention-items.schema';

interface AttentionMemoGroupProps {
  /** 묶음 전체 개수 — 아직 이어 받지 않은 것도 센다 */
  count: number;
  items: AttentionItem[];
  now: Date;
  isConsentWithdrawn: boolean;
  onConsentRequired: () => void;
  onSaved: (result: UpdateItemMemoResult) => void;
  onSaveFailed: () => void;
}

/** "메모가 필요해요" 묶음 — 내용을 읽을 수 없는데 메모가 없는 것 (PRD 4-1, 시안 5804:26997) */
export function AttentionMemoGroup({
  count,
  items,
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
      <ul className="flex flex-col gap-16">
        {items.map((item) => (
          <li key={item.card.itemId}>
            <AttentionMemoCard
              item={item}
              now={now}
              isConsentWithdrawn={isConsentWithdrawn}
              onConsentRequired={onConsentRequired}
              onSaved={onSaved}
              onSaveFailed={onSaveFailed}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
