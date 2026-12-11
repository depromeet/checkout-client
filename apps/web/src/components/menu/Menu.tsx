'use client';

/**
 * 시안 `Menu` (1팀 파일 Design System 페이지) 를 따른다 — 정렬 · 더보기 같은 드롭다운 판.
 * 시안에 변형 속성이 없어 props 를 따로 두지 않는다(C-57). 칸은 `MenuItem` 을 children 으로 넣는다.
 * 폭 · 위치 · 열고 닫기는 쓰는 쪽이 정한다 — 이 컴포넌트는 판과 키보드 이동만 맡는다(시안 폭 200 은 쓰는 쪽 몫).
 * 열려 있을 때만 그린다 — 휴대폰 뒤로 가기 기록 칸(`useModalHistory`, 여는 쪽이 건다)이 그려진 판을 열린 메뉴로 센다.
 * `role="menu"` · 위아래 화살표 · Home · End 로 칸 사이 포커스를 옮긴다(WAI-ARIA Menu). 이름은 `aria-label` 로 준다.
 * 쓰는 토큰: 반경 `radius/12` · 위아래 `spacing/8` · 바탕 `white` · 그림자 `Shadow/Normal/Medium`.
 */
import type { ComponentProps, KeyboardEvent } from 'react';

import { cn } from '@/lib/cn';

export interface MenuProps extends Omit<ComponentProps<'div'>, 'aria-label'> {
  /** 화면 낭독기가 읽을 메뉴 이름 */
  'aria-label': string;
}

type FocusTarget = 'previous' | 'next' | 'first' | 'last';

const TARGET_BY_KEY: Partial<Record<string, FocusTarget>> = {
  ArrowUp: 'previous',
  ArrowDown: 'next',
  Home: 'first',
  End: 'last',
};

function handleArrowKey(event: KeyboardEvent<HTMLDivElement>) {
  const target = TARGET_BY_KEY[event.key];
  if (target === undefined) return;
  const items = [
    ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
      '[role^="menuitem"]:not(:disabled)',
    ),
  ];
  if (items.length === 0) return;
  // 포커스가 칸 위에 없으면(판 빈 곳을 누른 뒤) -1 — 위로는 마지막 칸, 아래로는 첫 칸으로 간다
  const current = items.findIndex((item) => item === document.activeElement);
  const index: Record<FocusTarget, number> = {
    previous: current <= 0 ? items.length - 1 : current - 1,
    next: (current + 1) % items.length,
    first: 0,
    last: items.length - 1,
  };
  const next = items.at(index[target]);
  if (next === undefined) return;
  event.preventDefault();
  next.focus();
}

export function Menu({ className, onKeyDown, ...props }: MenuProps) {
  return (
    <div
      role="menu"
      // 판 자체는 Tab 으로 들르지 않고, 칸이 포커스를 받는다
      tabIndex={-1}
      className={cn(
        'flex flex-col rounded-12 bg-white py-8 shadow-normal-medium',
        className,
      )}
      onKeyDown={(event) => {
        if (onKeyDown !== undefined) onKeyDown(event);
        handleArrowKey(event);
      }}
      {...props}
    />
  );
}
