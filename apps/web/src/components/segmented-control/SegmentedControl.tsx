'use client';

/**
 * 시안 `Segmented Control`(4865:30963)을 따른다 — 둘 이상 가운데 하나를 골라 아래 내용을 바꾸는 줄.
 * 칸은 `SegmentedControlItem` 을 children 으로 넣고 같은 폭으로 나눈다. 고른 값은 부모가 `value` · `onValueChange` 로 쥔다(C-61 · C-62).
 * 쓰는 토큰: 높이 `dimension/48` · 바탕 `gray/50` · 반경 `radius/12`.
 */
import { type ComponentProps, createContext, use } from 'react';

import { cn } from '@/lib/cn';

interface SegmentedControlContextValue {
  value: string;
  onValueChange: (value: string) => void;
}

const SegmentedControlContext =
  createContext<SegmentedControlContextValue | null>(null);

/** 감싼 `SegmentedControl` 의 값 — 밖에서 쓰면 null */
export function useSegmentedControlContext() {
  return use(SegmentedControlContext);
}

export interface SegmentedControlProps extends Omit<
  ComponentProps<'div'>,
  'aria-label'
> {
  /** 묶음을 화면 낭독기가 읽을 이름 */
  'aria-label': string;
  value: string;
  onValueChange: (value: string) => void;
}

export function SegmentedControl({
  value,
  onValueChange,
  className,
  ...props
}: SegmentedControlProps) {
  return (
    <SegmentedControlContext value={{ value, onValueChange }}>
      <div
        role="group"
        // ⚠️ C-56 예외: 안쪽 여백 3 — 시안에 토큰이 없다
        className={cn(
          'flex h-dimension-48 rounded-12 bg-gray-50 p-[3px] *:flex-1',
          className,
        )}
        {...props}
      />
    </SegmentedControlContext>
  );
}
