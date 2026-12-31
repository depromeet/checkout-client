import type { ReactNode } from 'react';

import { LEAVE_MS } from '@/features/collection/useLeavingCards';
import type { FoldUnit } from '@/features/collection/utils';
import { cn } from '@/lib/cn';

const FADE_EASE = 'cubic-bezier(.4, 0, 1, 1)';
const FOLD_EASE = 'cubic-bezier(.32, .72, 0, 1)';
/** 묶음째 사라질 때 둘째 카드부터 첫 카드보다 늦는 시간 */
const STAGGER_MS = 60;

interface AttentionFoldProps {
  /** 이 칸이 카드 한 장인가 묶음 전체인가 */
  unit: FoldUnit;
  /**
   * 목록에서 빠졌으면 접히는 단위, 아니면 null. 빠지면 흐려지고, 접히는 단위가 이 칸이면 빈자리까지 접는다 —
   * 묶음째 접힐 때 그 안의 카드는 흐려지기만 한다
   */
  leaving: FoldUnit | null;
  /** 묶음 안에서 몇 번째 카드인가 */
  order?: number;
  /** 접힐 칸. 아래 여백도 안에 두어야 함께 접힌다 */
  children: ReactNode;
}

/**
 * 끝난 카드 · 빈 묶음을 접는다 — 먼저 흐려지고, 그 뒤 빈자리가 접히며 아래가 올라온다 (시안 모션 6889:12970).
 * 높이를 재지 않고 그리드 행을 1fr → 0fr 로 줄인다. 동작 줄이기를 켜면 움직임 없이 바로 사라진다
 */
export function AttentionFold({
  unit,
  leaving,
  order = 0,
  children,
}: AttentionFoldProps) {
  const isLeaving = leaving !== null;
  const isFolding = leaving === unit;
  const { fade, fold } = LEAVE_MS[unit];
  const delay = !isFolding && order > 0 ? STAGGER_MS : 0;

  return (
    <div
      inert={isLeaving}
      className={cn(
        'grid grid-cols-1 motion-reduce:transition-none!',
        isFolding ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]',
        isLeaving && 'opacity-0',
        isLeaving && unit === 'card' && 'scale-96',
      )}
      style={{
        transition: `opacity ${fade}ms ${FADE_EASE} ${delay}ms, scale ${fade}ms ${FADE_EASE} ${delay}ms, grid-template-rows ${fold}ms ${FOLD_EASE} ${fade}ms`,
      }}
    >
      {/* 접히지 않을 때는 자르지 않는다 — 버튼 초점 테두리가 칸 밖으로 나온다 */}
      <div className={cn('min-h-0', isFolding && 'overflow-hidden')}>
        {children}
      </div>
    </div>
  );
}
