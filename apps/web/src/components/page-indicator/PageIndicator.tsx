/**
 * 시안 `Page Indicator`(4865:29127)를 따른다 — 여러 장 가운데 몇 번째인지 보이는 점 하나. 장마다 하나씩 6 간격으로 늘어놓는다.
 * 시안 Active 는 props 가 아니라 ARIA 상태로(C-57): 지금 장의 점에 `aria-current="step"` 을 준다.
 * 누르면 그 장으로 가는 버튼이다 — 마우스로는 밀어 넘기기 어렵다. 점이 작아 누르는 자리를 위아래로 넓힌다.
 * 쓰는 토큰: 높이 `spacing/6` · 폭 `spacing/6`(지금 장 `dimension/18`) · 색 `gray/150`(지금 장 `primary/500`).
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

export interface PageIndicatorProps extends Omit<
  ComponentProps<'button'>,
  'aria-label' | 'children'
> {
  /** 점뿐이라 화면 낭독기가 읽을 이름 (C-42) */
  'aria-label': string;
}

export function PageIndicator({
  type = 'button',
  className,
  ...props
}: PageIndicatorProps) {
  return (
    <button
      type={type}
      className={cn(
        'relative h-6 w-6 shrink-0 rounded-full bg-gray-150 after:absolute after:-inset-x-2 after:-inset-y-12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 aria-[current=step]:w-dimension-18 aria-[current=step]:bg-primary-500',
        className,
      )}
      {...props}
    />
  );
}
