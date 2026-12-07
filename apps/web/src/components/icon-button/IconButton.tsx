/**
 * 시안 `Icon Button` (Depromeet19 Design System · 🧩 Components) 을 따른다.
 * 시안 속성은 같은 이름의 props 로(C-57): Size → `size`(Large 48 · Medium 40 · Small 32, 아이콘 24 · 20 · 16),
 * Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다. Solid(검정) · Tonal · Outlined · White(회색 바탕 위) · Ghost.
 * 기본값은 시안 세트의 기본 변형(Size=Large, Type=Solid) — 그 변형을 쓸 때는 props 를 적지 않는다.
 * State 는 props 가 아니라 브라우저 상태로: Pressed → `active:`, Disabled → `disabled`.
 * 아이콘은 컴포넌트로 받고 크기는 여기서 정한다(C-59). 글자가 없어 `aria-label` 이 필수다(C-42 · C-58).
 * 쓰는 토큰: 크기 `dimension/48 · 40 · 32` · `icon-button/radius(-small)`, 색 `color/action` · `color/on-action` · `color/fill-tonal` · `color/border`
 * · `color/bg` · `color/text-strong` · `color/text-neutral`, 눌림 `*-pressed` · `color/fill-pressed`, 꺼짐 `color/disabled-bg` · `color/disabled-fg`.
 */
import type { ComponentProps, ComponentType } from 'react';

import type { IconProps } from '@/components/icons/SvgIcon';
import { cn } from '@/lib/cn';

export type IconButtonVariant =
  'solid' | 'tonal' | 'outlined' | 'white' | 'ghost';
export type IconButtonSize = 'large' | 'medium' | 'small';

export interface IconButtonProps extends Omit<
  ComponentProps<'button'>,
  'children' | 'aria-label'
> {
  /** 시안 기본 변형 Type=Solid */
  variant?: IconButtonVariant;
  /** 시안 기본 변형 Size=Large */
  size?: IconButtonSize;
  icon: ComponentType<IconProps>;
  /** 아이콘만 보여서 화면 낭독기가 읽을 이름 (C-42) */
  'aria-label': string;
}

const BASE_CLASS =
  'inline-flex shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong';

// 꺼진 버튼에는 눌림 색이 들지 않게 `enabled:active:` 로 건다
const VARIANT_CLASS: Record<IconButtonVariant, string> = {
  solid:
    'bg-action text-on-action enabled:active:bg-action-pressed disabled:bg-disabled-bg disabled:text-disabled-fg',
  tonal:
    'bg-fill-tonal text-text-strong enabled:active:bg-fill-tonal-pressed disabled:bg-disabled-bg disabled:text-disabled-fg',
  outlined:
    'border border-border text-text-strong enabled:active:bg-fill-pressed disabled:text-disabled-fg',
  white:
    'bg-bg text-text-strong enabled:active:bg-fill-pressed disabled:bg-disabled-bg disabled:text-disabled-fg',
  ghost:
    'text-text-neutral enabled:active:bg-fill-pressed disabled:text-disabled-fg',
};

const SIZE_CLASS: Record<IconButtonSize, string> = {
  large: 'size-dimension-48 rounded-icon-button-radius',
  medium: 'size-dimension-40 rounded-icon-button-radius',
  small: 'size-dimension-32 rounded-icon-button-radius-small',
};

const ICON_SIZE_CLASS: Record<IconButtonSize, string> = {
  large: 'size-dimension-24',
  medium: 'size-dimension-20',
  small: 'size-dimension-16',
};

export function IconButton({
  variant = 'solid',
  size = 'large',
  icon: Icon,
  type = 'button',
  className,
  ...props
}: IconButtonProps) {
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
      <Icon className={ICON_SIZE_CLASS[size]} />
    </button>
  );
}
