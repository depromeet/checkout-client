'use client';

/**
 * 시안 `Tab Item` (Depromeet19 Design System · 🧩 Components) 을 따른다 — `Tab` 안의 탭 칸 하나.
 * 시안 State(Active · Inactive)는 props 가 아니라 ARIA 상태로(C-57): 감싼 `Tab` 의 `value` 와 자기 `value` 를 견줘 `aria-selected` 를 건다(C-61).
 * Active: 글자 `Body 2 Normal/Bold` `color/text-strong` + 아래 막대 2 `color/action` / Inactive: `Body 2 Normal/Medium` `color/text-alternative`.
 * 왼쪽 · 오른쪽 화살표로 옆 탭을 고른다(WAI-ARIA Tabs). 폭은 감싼 `Tab` 의 Type 이 정한다.
 * 쓰는 토큰: 높이 `tab/height` · 좌우 `spacing/12` · 막대 높이 `spacing/2`.
 */
import type { ComponentProps, KeyboardEvent } from 'react';

import { useTabContext } from '@/components/tab/Tab';
import { cn } from '@/lib/cn';

export interface TabItemProps extends Omit<ComponentProps<'button'>, 'value'> {
  value: string;
}

const MOVE_BY_KEY: Partial<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
};

function handleArrowKey(event: KeyboardEvent<HTMLButtonElement>) {
  const move = MOVE_BY_KEY[event.key];
  const tablist = event.currentTarget.closest('[role="tablist"]');
  if (move === undefined || !tablist) return;
  const tabs = [
    ...tablist.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]:not(:disabled)',
    ),
  ];
  const next = tabs.at(
    (tabs.indexOf(event.currentTarget) + move) % tabs.length,
  );
  if (!next) return;
  event.preventDefault();
  next.focus();
  next.click();
}

export function TabItem({
  value,
  className,
  onClick,
  onKeyDown,
  children,
  ...props
}: TabItemProps) {
  const tab = useTabContext();
  const isSelected = tab !== null && tab.value === value;

  return (
    <button
      type="button"
      role="tab"
      aria-selected={isSelected}
      tabIndex={isSelected ? 0 : -1}
      className={cn(
        'group flex h-dimension-tab-height flex-col items-center justify-between px-12 typo-body-2-normal-medium text-text-alternative focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-text-strong aria-selected:typo-body-2-normal-bold aria-selected:text-text-strong',
        className,
      )}
      onClick={(event) => {
        if (onClick !== undefined) onClick(event);
        if (tab !== null) tab.onValueChange(value);
      }}
      onKeyDown={(event) => {
        if (onKeyDown !== undefined) onKeyDown(event);
        handleArrowKey(event);
      }}
      {...props}
    >
      <span aria-hidden="true" className="h-2" />
      {children}
      {/* 탭 줄의 아래 선보다 위에 오도록 relative 로 둔다 */}
      <span
        aria-hidden="true"
        className="relative h-2 self-stretch group-aria-selected:bg-action"
      />
    </button>
  );
}
