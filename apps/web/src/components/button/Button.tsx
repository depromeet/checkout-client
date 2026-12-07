/**
 * 시안 `Button` (Depromeet19 Design System · 🧩 Components) 을 따른다.
 * 시안 속성은 같은 이름의 props 로(C-57): Size → `size`(Large 56 · Medium 48 · Small 36),
 * Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다. Primary(오렌지) · Action(검정) · Secondary · Outlined · Text · Negative(빨간 글씨 고스트).
 * 기본값은 시안 세트의 기본 변형(Size=Large, Type=Primary) — 그 변형을 쓸 때는 props 를 적지 않는다.
 * State 는 props 가 아니라 브라우저 상태로: Pressed → `active:`, Disabled → `disabled`.
 * 쓰는 토큰: 크기 `button/height-*` · `button/padding-*` · `button/radius(-small)`, 색 `color/primary` · `color/action` · `color/fill-tonal` · `color/border`
 * · `color/text-strong` · `color/text-neutral` · `color/negative`, 눌림 `*-pressed` · `color/fill-pressed` · `color/negative-surface`, 꺼짐 `color/disabled-bg` · `color/disabled-fg`.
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
  'inline-flex shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong';

// 꺼진 버튼에는 눌림 색이 들지 않게 `enabled:active:` 로 건다
const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-on-primary enabled:active:bg-primary-pressed disabled:bg-disabled-bg disabled:text-disabled-fg',
  action:
    'bg-action text-on-action enabled:active:bg-action-pressed disabled:bg-disabled-bg disabled:text-disabled-fg',
  secondary:
    'bg-fill-tonal text-text-strong enabled:active:bg-fill-tonal-pressed disabled:bg-disabled-bg disabled:text-disabled-fg',
  outlined:
    'border border-border text-text-strong enabled:active:bg-fill-pressed disabled:text-disabled-fg',
  text: 'text-text-neutral enabled:active:bg-fill-pressed disabled:text-disabled-fg',
  negative:
    'text-negative enabled:active:bg-negative-surface disabled:text-disabled-fg',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  large:
    'h-dimension-button-height-large gap-6 rounded-button-radius px-button-padding-large typo-body-1-normal-bold',
  medium:
    'h-dimension-button-height-medium gap-4 rounded-button-radius px-button-padding-medium typo-body-2-normal-bold',
  small:
    'h-dimension-button-height-small gap-4 rounded-button-radius-small px-button-padding-small typo-label-1-normal-bold',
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
        className,
      )}
      {...props}
    />
  );
}
