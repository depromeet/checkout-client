'use client';

/**
 * 시안 `Bottom Navigation` (Depromeet19 Design System · 🧩 Components) 을 따른다 — 화면 아래 탭 바.
 * 시안 속성 Active(Collection · Chat · Import)는 어느 탭이 켜졌는지라 props 로 따로 두지 않고(C-57),
 * 켜진 탭의 href 를 `value` 로 받아 칸(`BottomNavItem`)이 자기 `href` 와 견준다(C-61). 이 컴포넌트는 라우터를 모른다.
 * 폭 전체 · 위 1px 선 `color/divider` · 탭 줄 51(위 `spacing/2`) + 아래 Safe Area · 칸은 균등.
 * Safe Area 는 시안의 34 가 아니라 기기 값(`env(safe-area-inset-bottom)`)으로 비운다 — 34 는 홈 바 있는 iPhone 값이라
 * 다른 기기 · 데스크톱에선 빈칸만 남는다. 홈 바 있는 iPhone 에선 34 가 된다(루트 레이아웃 `viewportFit: 'cover'` 필요).
 * 바탕은 시안 노드 값 `color/on-status`(흰색)를 따른다 — 시안 설명 글은 `color/bg-page` 라고 적혀 있어 서로 다르다.
 */
import { type ComponentProps, createContext, use } from 'react';

import { cn } from '@/lib/cn';

const BottomNavigationValueContext = createContext<string | null>(null);

/** 켜진 탭의 href — `BottomNavigation` 밖에서 쓰면 null */
export function useBottomNavigationValue() {
  return use(BottomNavigationValueContext);
}

export interface BottomNavigationProps extends Omit<
  ComponentProps<'nav'>,
  'aria-label'
> {
  /** 화면 낭독기가 읽을 내비게이션 이름 */
  'aria-label': string;
  /** 켜진 탭의 href — 어느 탭도 아니면 빈 값 */
  value: string;
}

export function BottomNavigation({
  value,
  className,
  children,
  ...props
}: BottomNavigationProps) {
  return (
    <BottomNavigationValueContext value={value}>
      <nav
        className={cn('border-t border-divider bg-on-status', className)}
        {...props}
      >
        {/* ⚠️ C-56 예외: 탭 줄 높이 51 — 시안에 토큰이 없다(`bottom-nav/height` 토큰은 56 으로 시안 그림과 다르다) */}
        <ul className="flex h-[51px] pt-2">{children}</ul>
        <div aria-hidden="true" className="h-[env(safe-area-inset-bottom)]" />
      </nav>
    </BottomNavigationValueContext>
  );
}
