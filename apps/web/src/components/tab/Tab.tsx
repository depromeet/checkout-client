'use client';

/**
 * 시안 `Tab` (Depromeet19 Design System · 🧩 Components) 을 따른다 — `Tab Item` 을 늘어놓은 탭 줄.
 * 시안 속성은 같은 이름의 props 로(C-57): Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다.
 * Fixed(칸을 균등 분할) · Scrollable(칸은 글자 폭, 좌우 8 · 넘치면 가로 스크롤).
 * 탭 칸은 `TabItem` 을 children 으로 넣는다. 고른 탭은 부모가 `value` · `onValueChange` 로 쥔다(C-61 · C-62).
 * 아래 1px 선은 칸 높이(48)에 겹쳐 그린다 — 시안 탭 줄 높이가 48 그대로다. 고른 칸의 막대가 선 위에 온다.
 * 선은 가로 스크롤 상자 바깥 감싸개에 그린다 — 스크롤 상자 안에 그리면 처음 보이는 폭에서 끊겨, 밀어 본 뒤쪽 칸 아래가 빈다.
 * `className` 은 감싸개에, 나머지 속성(`aria-label` 등)은 탭 목록(`role="tablist"`)에 간다.
 * 쓰는 토큰: 바탕 `color/bg` · 아래 선 `color/border` · Scrollable 좌우 `spacing/8`.
 */
import { type ComponentProps, createContext, use } from 'react';

import { cn } from '@/lib/cn';

export type TabVariant = 'fixed' | 'scrollable';

interface TabContextValue {
  value: string;
  onValueChange: (value: string) => void;
}

const TabContext = createContext<TabContextValue | null>(null);

/** 감싼 `Tab` 의 값 — 밖에서 쓰면 null */
export function useTabContext() {
  return use(TabContext);
}

export interface TabProps extends Omit<ComponentProps<'div'>, 'aria-label'> {
  /** 시안 기본 변형 Type=Fixed */
  variant?: TabVariant;
  /** 탭 묶음을 화면 낭독기가 읽을 이름 */
  'aria-label': string;
  /** 고른 탭의 `value` — 늘 칸 중 하나와 같아야 한다. 맞는 칸이 없으면 모든 칸이 `tabIndex=-1` 이라 키보드로 들어올 수 없다 */
  value: string;
  onValueChange: (value: string) => void;
}

const VARIANT_CLASS: Record<TabVariant, string> = {
  fixed: '*:flex-1',
  scrollable: 'overflow-x-auto px-8 *:shrink-0',
};

export function Tab({
  variant = 'fixed',
  value,
  onValueChange,
  className,
  ...props
}: TabProps) {
  return (
    <TabContext value={{ value, onValueChange }}>
      <div
        className={cn(
          'relative bg-bg before:absolute before:inset-x-0 before:bottom-0 before:h-px before:bg-border',
          className,
        )}
      >
        <div
          role="tablist"
          className={cn('flex', VARIANT_CLASS[variant])}
          {...props}
        />
      </div>
    </TabContext>
  );
}
