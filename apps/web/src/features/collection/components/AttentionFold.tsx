import type { ReactNode } from 'react';

import { FOLD_MS } from '@/features/collection/useLeavingCards';
import { cn } from '@/lib/cn';

interface AttentionFoldProps {
  /** 접는 것 — 카드 한 장이나 묶음 전체 */
  size: keyof typeof FOLD_MS;
  isFolding: boolean;
  /** 접힐 칸. 아래 여백도 안에 두어야 함께 접힌다 */
  children: ReactNode;
}

/**
 * 끝난 카드 · 빈 묶음을 접는다 — 먼저 흐려지고 높이가 0 이 된다 (디자인 프로토타입 12/30).
 * 높이를 재지 않고 그리드 행을 1fr → 0fr 로 줄인다. 동작 줄이기를 켜면 움직임 없이 바로 사라진다
 */
export function AttentionFold({
  size,
  isFolding,
  children,
}: AttentionFoldProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 motion-reduce:transition-none!',
        isFolding ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr]',
      )}
      style={{
        transition: `grid-template-rows ${FOLD_MS[size]}ms cubic-bezier(.2, 0, 0, 1), opacity 160ms ease-out`,
      }}
    >
      {/* 접히지 않을 때는 자르지 않는다 — 버튼 초점 테두리가 칸 밖으로 나온다 */}
      <div className={cn('min-h-0', isFolding && 'overflow-hidden')}>
        {children}
      </div>
    </div>
  );
}
