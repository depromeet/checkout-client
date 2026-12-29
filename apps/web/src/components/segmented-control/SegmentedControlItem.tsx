'use client';

/**
 * 시안 `Segmented Control/Resource` 를 따른다 — `SegmentedControl` 안의 칸 하나.
 * 고른 상태는 props 가 아니라 ARIA 상태로(C-57): 감싼 `SegmentedControl` 의 `value` 와 견줘 `aria-pressed` 를 건다(C-61).
 * 고름: 바탕 `white` · `Body 1 Normal/Bold` `gray/700` · 그림자 `Shadow/Drop/Small` / 안 고름: `Body 1 Normal/Medium` `gray/400`.
 */
import type { ComponentProps } from 'react';

import { useSegmentedControlContext } from '@/components/segmented-control/SegmentedControl';
import { cn } from '@/lib/cn';

export interface SegmentedControlItemProps extends Omit<
  ComponentProps<'button'>,
  'value'
> {
  value: string;
}

export function SegmentedControlItem({
  value,
  className,
  onClick,
  ...props
}: SegmentedControlItemProps) {
  const control = useSegmentedControlContext();

  return (
    <button
      type="button"
      aria-pressed={control !== null && control.value === value}
      className={cn(
        'rounded-10 px-16 typo-body-1-normal-medium text-gray-400 focus-visible:outline-2 focus-visible:outline-gray-900 aria-pressed:bg-white aria-pressed:typo-body-1-normal-bold aria-pressed:text-gray-700 aria-pressed:drop-shadow-small',
        className,
      )}
      onClick={(event) => {
        if (onClick !== undefined) onClick(event);
        if (control !== null) control.onValueChange(value);
      }}
      {...props}
    />
  );
}
