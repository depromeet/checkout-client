/**
 * 시안 `Button` (1팀 파일 Design System 페이지) 을 따른다.
 * 시안 속성은 같은 이름의 props 로(C-57): Size → `size`(Large 56 · Medium 48 · Small 36),
 * Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다. Primary(오렌지) · Action(검정) · Secondary · Outlined · Text · Negative(바탕 없이 `primary/500` 글씨 — 시안 그대로).
 * 기본값은 시안 세트의 기본 변형(Size=Large, Type=Primary) — 그 변형을 쓸 때는 props 를 적지 않는다.
 * Large 의 Primary 그라데이션 · Secondary 글자색(`gray/700`) · 모서리 16 은 새 시안(2981:21975 · 2981:21995)이고, 나머지 크기는 아직 맞추지 않았다.
 * State 는 props 가 아니라 브라우저 상태로: Pressed → `active:`, Disabled → `disabled`.
 * 쓰는 토큰: 크기 `dimension/36 · 48 · 56` · `spacing/12 · 16 · 20` · 반경 `radius/16`(Large) · `radius/10`(Medium) · `radius/8`(Small), 색 `primary/500` · `gray/900` · `gray/50` · `gray/100`
 * · `gray/900` · `gray/800` · `primary/500`, 눌림 `primary/600` · `gray/800` · `gray/100` · `gray/50` · `primary/50`, 꺼짐 `gray/50` · `gray/200`.
 * 시안 버튼에는 아이콘 자리가 없어 `leading`/`trailing` 슬롯은 두지 않는다. 아이콘만 있는 버튼은 `IconButton`.
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

export type ButtonVariant =
  'primary' | 'action' | 'secondary' | 'outlined' | 'text' | 'negative';
export type ButtonSize = 'large' | 'medium' | 'small';

export interface ButtonProps extends ComponentProps<'button'> {
  /** 시안 기본 변형 Type=Primary */
  variant?: ButtonVariant;
  /** 시안 기본 변형 Size=Large */
  size?: ButtonSize;
}

const BASE_CLASS =
  'inline-flex shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900';

// 꺼진 버튼에는 눌림 색이 들지 않게 `enabled:active:` 로 건다
const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-500 text-white enabled:active:bg-primary-600 disabled:bg-gray-50 disabled:text-gray-200',
  action:
    'bg-gray-900 text-white enabled:active:bg-gray-800 disabled:bg-gray-50 disabled:text-gray-200',
  secondary:
    'bg-gray-50 text-gray-900 enabled:active:bg-gray-100 disabled:bg-gray-50 disabled:text-gray-200',
  outlined:
    'border border-gray-100 text-gray-800 enabled:active:bg-gray-50 disabled:text-gray-200',
  text: 'text-gray-800 enabled:active:bg-gray-50 disabled:text-gray-200',
  negative:
    'text-primary-500 enabled:active:bg-primary-50 disabled:text-gray-200',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  large: 'h-dimension-56 gap-6 rounded-16 px-20 typo-body-1-normal-bold',
  medium: 'h-dimension-48 gap-4 rounded-10 px-16 typo-body-2-normal-bold',
  small: 'h-dimension-36 gap-4 rounded-8 px-12 typo-label-1-normal-bold',
};

// Large 에만 있는 시안 모양 — 왼쪽 아래에서 번지는 밝은 주황. 꺼진 버튼에는 그리지 않는다
// ⚠️ C-56 예외: 그라데이션 색 · 반지름(너비 60% · 높이 160%)은 시안에 토큰이 없다
const LARGE_VARIANT_CLASS: Partial<Record<ButtonVariant, string>> = {
  primary:
    'enabled:bg-[radial-gradient(60%_160%_at_0%_100%,rgb(255_138_102/0.8)_0%,rgb(255_106_69/0.8)_35%,rgb(255_69_36/0)_90%)]',
  secondary: 'enabled:text-gray-700',
};

export function Button({
  variant = 'primary',
  size = 'large',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        BASE_CLASS,
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        size === 'large' && LARGE_VARIANT_CLASS[variant],
        className,
      )}
      {...props}
    />
  );
}
