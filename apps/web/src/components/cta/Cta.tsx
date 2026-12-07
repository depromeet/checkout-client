/**
 * 시안 `CTA` (Depromeet19 Design System · 🧩 Components) 를 따른다 — 화면 아래에 붙는 버튼 영역.
 * 시안 속성은 같은 이름의 props 로(C-57): Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다.
 * Single(버튼 하나 · 폭 전체) · Double(나란히 같은 폭) · Vertical(위아래로 쌓기). 버튼은 `Button` Large 를 children 으로 넣는다 —
 * 시안 버튼은 Single = Primary, Double = Secondary · Primary, Vertical = Primary · Text 이고, 고르는 것은 쓰는 쪽이다.
 * 시안 설명의 "Safe Area 34 on-off" 는 `safeArea` 로 — 켜면 버튼 칸 아래에 기기 아래 안전 영역(`env(safe-area-inset-bottom)`)을 비운다.
 * 34 는 홈 바 있는 iPhone 값이라 고정하지 않는다 — 그 기기에선 34, 홈 바 없는 기기 · 데스크톱에선 0(`BottomNavigation` 과 같다).
 * 상태 속성이 없어 State 는 없다. 쓰는 토큰: 바탕 `color/bg` · 좌우 `cta/padding-x` · 위아래 `spacing/12` · 버튼 사이 `spacing/8`.
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

export type CtaVariant = 'single' | 'double' | 'vertical';

export interface CtaProps extends ComponentProps<'div'> {
  /** 시안 기본 변형 Type=Single */
  variant?: CtaVariant;
  /** 시안 Safe Area on-off — 켜면 아래에 기기 아래 안전 영역만큼 비운다 */
  safeArea: boolean;
}

// Single · Double 은 같은 줄에 같은 폭으로 늘린다 — 둘은 버튼 수만 다르다
const VARIANT_CLASS: Record<CtaVariant, string> = {
  single: '*:flex-1',
  double: '*:flex-1',
  vertical: 'flex-col',
};

export function Cta({
  variant = 'single',
  safeArea,
  className,
  children,
  ...props
}: CtaProps) {
  return (
    <div className={cn('bg-bg', className)} {...props}>
      <div
        className={cn(
          'flex gap-8 px-cta-padding-x py-12',
          VARIANT_CLASS[variant],
        )}
      >
        {children}
      </div>
      {safeArea && (
        <div aria-hidden="true" className="h-[env(safe-area-inset-bottom)]" />
      )}
    </div>
  );
}
