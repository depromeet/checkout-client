import { useEffect, useState } from 'react';

import {
  attentionItems,
  type LeavingCard,
  nextLeavingCards,
  withLeavingCards,
} from '@/features/collection/utils';
import type {
  AttentionGroup,
  AttentionPage,
} from '@/lib/api/get-attention-items.schema';
import { attentionGroupCount } from '@/lib/query/collection-cache';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

/** 토스트가 뜨고 접기 시작할 때까지 (디자인 프로토타입 12/30) */
const HOLD_MS = 200;
/** 접히는 시간 — `AttentionFold` 가 같은 값으로 움직인다 */
export const FOLD_MS = { card: 360, group: 420 } as const;

/**
 * 묶음에서 빠진 카드를 접히는 동안 남겨 둔다 — 받은 목록에는 이미 없어 그대로 그리면 바로 사라진다.
 * 개수는 빠질 때가 아니라 접기 시작할 때 준다. 하나도 남지 않으면 카드 대신 묶음을 제목까지 접는다(`isFolding`) —
 * 그때 묶음의 개수(`groupCount`)는 0 으로 바꾸지 않고 접히던 수를 그대로 둔다.
 */
export function useLeavingCards(
  data: { pages: AttentionPage[] },
  group: AttentionGroup,
) {
  const items = attentionItems(data);
  const count = attentionGroupCount(data, group);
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
      leaving,
    );
    setSeen(data);
    setLeaving(current);
  }

  const isEmpty = count === 0;
  useEffect(() => {
    if (leaving.length === 0) return;
    const isHolding = leaving.some(({ phase }) => phase === 'holding');
    const foldMs = isEmpty ? FOLD_MS.group : FOLD_MS.card;
    const timer = window.setTimeout(
      () =>
        setLeaving(
          isHolding
            ? leaving.map((card) => ({ ...card, phase: 'folding' }))
            : [],
        ),
      isHolding ? HOLD_MS : foldMs,
    );
    return () => window.clearTimeout(timer);
  }, [isEmpty, leaving]);

  const shownCount =
    count + current.filter(({ phase }) => phase === 'holding').length;
  const isFolding = isEmpty && current.some(({ phase }) => phase === 'folding');
  return {
    cards: withLeavingCards(items, current),
    count: shownCount,
    groupCount: isFolding ? current.length : shownCount,
    isFolding,
  };
}
