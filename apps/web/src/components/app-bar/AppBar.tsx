/**
 * 시안 `App Bar` (1팀 파일 Design System 페이지) 를 따른다 — 화면 맨 위 제목 줄. 옛 `PageHeader` · `TopNavigation` 을 합쳤다.
 * 시안 속성은 같은 이름의 props 로(C-57): Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다.
 * Default(제목 왼쪽) · Center(제목 가운데, 양쪽 칸 80 고정) · Large(버튼 줄 아래 큰 제목).
 * 시안 "뒤로가기/액션 버튼 on-off" 는 `leading` · `trailing` 슬롯으로 받는다(C-59) — 넣지 않으면 꺼진 것.
 * 버튼은 시안대로 `IconButton` Ghost · Medium(뒤로 가기 `Icon/caret-left`)을 쓰는 쪽이 넣는다. 이 컴포넌트는 라우터를 모른다.
 * 제목은 children, 화면 제목이라 `<h1>` 이다. 시안 "하단 구분선 on-off" 는 그려진 변형이 없어 아직 두지 않았다.
 * 상태 속성이 없어 State 는 없다. 쓰는 토큰: 높이 `dimension/56` · 좌우 `spacing/8` · 제목 좌우 `spacing/12`,
 * 바탕은 없다 — 시안 컴포넌트가 투명이라 놓인 화면 바탕(흰 · `gray/0`)을 그대로 보인다. 흰 띠가 필요한 화면은 `className` 으로 준다.
 * 제목 `gray/900` + `Headline 2/Bold`(Large 는 `Title 2/Bold` · 안쪽 `spacing/8 · 20 · 16`).
 */
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export type AppBarVariant = 'default' | 'center' | 'large';

export interface AppBarProps extends ComponentProps<'header'> {
  /** 시안 기본 변형 Type=Default */
  variant?: AppBarVariant;
  /** 제목 왼쪽 — 뒤로 가기 버튼 자리 */
  leading?: ReactNode;
  /** 오른쪽 — 액션 버튼 자리(시안은 둘) */
  trailing?: ReactNode;
}

// ⚠️ C-56 예외: Center 의 양쪽 칸 폭 80 — 시안에 토큰이 없다. 제목이 가운데 오도록 양쪽을 같은 폭으로 둔다
const SIDE_CLASS: Record<AppBarVariant, string> = {
  default: 'shrink-0',
  center: 'w-[80px] shrink-0',
  large: 'shrink-0',
};

const BAR_TITLE_CLASS: Record<Exclude<AppBarVariant, 'large'>, string> = {
  default: 'px-12 text-left',
  center: 'text-center',
};

export function AppBar({
  variant = 'default',
  leading,
  trailing,
  className,
  children,
  ...props
}: AppBarProps) {
  const isLarge = variant === 'large';

  return (
    <header className={className} {...props}>
      <div className="flex h-dimension-56 items-center px-8">
        <div className={cn('flex items-center', SIDE_CLASS[variant])}>
          {leading}
        </div>
        {isLarge ? (
          <div className="flex-1" />
        ) : (
          <h1
            className={cn(
              'min-w-0 flex-1 truncate typo-headline-2-bold text-gray-900',
              BAR_TITLE_CLASS[variant],
            )}
          >
            {children}
          </h1>
        )}
        <div
          className={cn('flex items-center justify-end', SIDE_CLASS[variant])}
        >
          {trailing}
        </div>
      </div>
      {isLarge && (
        <h1 className="px-20 pt-8 pb-16 typo-title-2-bold text-gray-900">
          {children}
        </h1>
      )}
    </header>
  );
}
