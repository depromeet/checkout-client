/**
 * 시안 `Chip` (1팀 파일 Design System 페이지) 을 따른다 — 눌러서 켜고 끄는 선택 칩.
 * 시안 속성은 같은 이름의 props 로(C-57): Size → `size`(Large 36 · Medium 32 · Small 28),
 * Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다. Outlined · Filled · White(회색 바탕 위).
 * 기본값은 시안 세트의 기본 변형(Size=Large, Type=Outlined) — 그 변형을 쓸 때는 props 를 적지 않는다.
 * State 는 props 가 아니라 브라우저 · ARIA 상태로: Selected → `aria-pressed`(선택은 모든 Type 이 검정 `gray/900`), Disabled → `disabled`.
 * 시안 Outlined 의 Selected 는 테두리가 없어 Default 보다 2px 좁다(Large 43 → 41) — 시안 그대로 테두리를 뺀다.
 * 숫자 뱃지(시안 Show Count)는 `trailing` 슬롯으로 받는다(C-59) — 시안에 뱃지 노드 값이 없어 넣을 것은 쓰는 쪽이 고른다.
 * 쓰는 토큰: 크기 `dimension/28 · 32 · 36` · `spacing/10 · 12 · 14` · `radius/full` · `spacing/4`, 색 `white` · `gray/100` · `gray/50`
 * · `gray/700` · `gray/900` · 선택 `gray/900` · `white` · 꺼짐 `gray/50` · `gray/200`.
 */
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export type ChipVariant = 'outlined' | 'filled' | 'white';
export type ChipSize = 'large' | 'medium' | 'small';

export interface ChipProps extends ComponentProps<'button'> {
  /** 시안 기본 변형 Type=Outlined */
  variant?: ChipVariant;
  /** 시안 기본 변형 Size=Large */
  size?: ChipSize;
  /** 글자 뒤 꾸밈 — 숫자 뱃지(시안 Show Count) 자리 */
  trailing?: ReactNode;
}

// 선택 색은 켜진 칩에만 — 꺼진 칩은 선택돼 있어도 꺼짐 색
const BASE_CLASS =
  'inline-flex shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 enabled:aria-pressed:bg-gray-900 enabled:aria-pressed:text-white disabled:bg-gray-50 disabled:text-gray-200';

const VARIANT_CLASS: Record<ChipVariant, string> = {
  outlined:
    'border border-gray-100 bg-white text-gray-700 enabled:aria-pressed:border-0',
  filled: 'bg-gray-50 text-gray-700',
  white: 'bg-white text-gray-900',
};

const SIZE_CLASS: Record<ChipSize, string> = {
  large: 'h-dimension-36 gap-4 px-14 typo-body-2-normal-medium',
  medium: 'h-dimension-32 gap-4 px-12 typo-label-1-normal-medium',
  small: 'h-dimension-28 gap-4 px-10 typo-label-2-medium',
};

export function Chip({
  variant = 'outlined',
  size = 'large',
  trailing,
  type = 'button',
  className,
  children,
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      className={cn(
        BASE_CLASS,
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        className,
      )}
      {...props}
    >
      {children}
      {trailing}
    </button>
  );
}
