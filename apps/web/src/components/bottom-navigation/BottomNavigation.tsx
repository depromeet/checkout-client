'use client';

/**
 * 시안 `Bottom Navigation` (1팀 파일 Design System 페이지) 을 따른다 — 화면 아래 탭 바.
 * 시안 속성 Active(Collection · Chat · MY)는 어느 탭이 켜졌는지라 props 로 따로 두지 않고(C-57),
 * 켜진 탭의 href 를 `value` 로 받아 칸(`BottomNavItem`)이 자기 `href` 와 견준다(C-61). 이 컴포넌트는 라우터를 모른다.
 * 폭 전체 · 탭 줄 52(위아래 `spacing/4` + 칸 44) + 아래 Safe Area · 칸은 가운데로 모으고 사이 `spacing/12`.
 * 탭 위에 붙는 화면은 이 높이를 `utils.ts` 의 `ABOVE_BOTTOM_NAV` 로만 쓴다 — 높이를 바꾸면 그 파일도 같이 고친다.
 * Safe Area 는 시안의 32 가 아니라 기기 값(`env(safe-area-inset-bottom)`)으로 비운다 — 시안 값은 홈 바 있는 iPhone 기준이라
 * 다른 기기 · 데스크톱에선 빈칸만 남는다(루트 레이아웃 `viewportFit: 'cover'` 필요).
 * 바탕은 위 선 없이, 위에서 26 까지 투명 → `white` 로 번지고 그 아래는 `white` 다(시안 `GRADIENT_LINEAR` 2981:23136 — 높이 84 의 30.9%).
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
        // ⚠️ C-56 예외: 번지는 길이 26 은 토큰이 없다(시안 그라데이션 값)
        className={cn(
          'bg-[linear-gradient(to_bottom,rgb(255_255_255/0),white_26px)]',
          className,
        )}
        {...props}
      >
        <ul className="flex justify-center gap-12 py-4">{children}</ul>
        <div aria-hidden="true" className="h-[env(safe-area-inset-bottom)]" />
      </nav>
    </BottomNavigationValueContext>
  );
}
