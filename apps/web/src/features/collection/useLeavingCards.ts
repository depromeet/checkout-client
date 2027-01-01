import { useEffect, useState } from 'react';

import {
  attentionItems,
  type AttentionPages,
  type FoldUnit,
  type LeavingCard,
  nextLeavingCards,
  withLeavingCards,
} from '@/features/collection/utils';
import type { AttentionGroup } from '@/lib/api/get-attention-items.schema';
import { attentionGroupCount } from '@/lib/query/collection-cache';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

/** 흐려지는 시간(fade)과, 그 뒤 빈자리가 접히며 아래가 올라오는 시간(fold) — `AttentionFold` 가 이 값으로 움직인다 (시안 모션 6889:12970) */
export const LEAVE_MS = {
  card: { fade: 140, fold: 260 },
  group: { fade: 200, fold: 340 },
} as const satisfies Record<FoldUnit, { fade: number; fold: number }>;

/**
 * 묶음에서 빠진 카드를 접히는 동안 남겨 둔다 — 받은 목록에는 이미 없어 그대로 그리면 바로 사라진다.
 * 하나도 남지 않으면 카드 대신 묶음을 제목까지 접는다(`isFolding`)
 */
export function useLeavingCards(data: AttentionPages, group: AttentionGroup) {
  const items = attentionItems(data);
  const count = attentionGroupCount(data, group);
  const unit: FoldUnit = count === 0 ? 'group' : 'card';
  const [seen, setSeen] = useState(data);
  const [leaving, setLeaving] = useState<LeavingCard[]>([]);
  // 다른 화면에 갔다 돌아오면 접히던 카드는 이미 없다
  useCloseOnHide(() => setLeaving([]));

  // 새 목록을 그리는 그 자리에서 정한다 — 효과에서 하면 카드가 한 번 사라졌다 나타난다
  let current = leaving;
  if (seen !== data) {
    current = nextLeavingCards(
      withLeavingCards(attentionItems(seen), leaving),
      items,
      unit,
    );
    setSeen(data);
    setLeaving(current);
  }

  useEffect(() => {
    if (leaving.length === 0) return;
    const { fade, fold } = LEAVE_MS[unit];
    const timer = window.setTimeout(() => setLeaving([]), fade + fold);
    return () => window.clearTimeout(timer);
  }, [leaving, unit]);

  const folded = current.filter((card) => card.unit === 'group').length;
  return {
    cards: withLeavingCards(items, current),
    count,
    /** 묶음 제목에 보일 개수 — 묶음째 접히는 동안에는 0 으로 바꾸지 않고 접히던 수를 둔다 */
    groupCount: count === 0 ? folded : count,
    isFolding: count === 0 && folded > 0,
  };
}
