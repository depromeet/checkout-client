/**
 * 시안 `Button` (1팀 파일 Design System 페이지) 을 따른다.
 * 시안 속성은 같은 이름의 props 로(C-57): Size → `size`(Large 56 · Medium 48 · Small 32),
 * Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다. Primary(오렌지) · Primary_tonal(옅은 오렌지 바탕 · `primary/500` 글씨) · Action(검정)
 * · Secondary · Outlined · Text · Negative(바탕 없이 `primary/500` 글씨 — 시안 그대로).
 * 기본값은 시안 세트의 기본 변형(Size=Large, Type=Primary) — 그 변형을 쓸 때는 props 를 적지 않는다.
 * Primary 는 Large · Medium 에서 왼쪽 아래에서 번지는 그라데이션이 겹친다(2981:21975 · 2981:22047) — Small 은 시안에서 꺼져 있어(불투명도 0) 단색이다.
 * State 는 props 가 아니라 브라우저 상태로: Pressed → `active:`, Disabled → `disabled`. 시안의 State=Loading(2026-12-23)은 아직 옮기지 않았다.
 * 쓰는 토큰: 크기 `dimension/32 · 48 · 56` · `spacing/12 · 16 · 20` · 반경 `radius/16`(Large) · `radius/12`(Medium) · `radius/8`(Small),
 * 색 `primary/500` · `primary/50` · `gray/900` · `gray/50` · `white` · `gray/100` · 글씨 `white` · `gray/700` · `primary/500`,
 * 눌림 `primary/600` · `primary/100` · `gray/800` · `gray/100` · `gray/50` · `primary/50`, 꺼짐 `gray/50` · `gray/200`.
 * 시안 버튼에는 아이콘 자리가 없어 `leading`/`trailing` 슬롯은 두지 않는다. 아이콘만 있는 버튼은 `IconButton`.
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

export type ButtonVariant =
  | 'primary'
  | 'primary-tonal'
  | 'action'
  | 'secondary'
  | 'outlined'
  | 'text'
  | 'negative';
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
  'primary-tonal':
    'bg-primary-50 text-primary-500 enabled:active:bg-primary-100 disabled:bg-gray-50 disabled:text-gray-200',
  action:
    'bg-gray-900 text-white enabled:active:bg-gray-800 disabled:bg-gray-50 disabled:text-gray-200',
  secondary:
    'bg-gray-50 text-gray-700 enabled:active:bg-gray-100 disabled:bg-gray-50 disabled:text-gray-200',
  outlined:
    'border border-gray-100 bg-white text-gray-700 enabled:active:bg-gray-50 disabled:bg-transparent disabled:text-gray-200',
  text: 'text-gray-700 enabled:active:bg-gray-50 disabled:text-gray-200',
  negative:
    'text-primary-500 enabled:active:bg-primary-50 disabled:text-gray-200',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  large: 'h-dimension-56 gap-6 rounded-16 px-20 typo-body-1-normal-bold',
  medium: 'h-dimension-48 gap-4 rounded-12 px-16 typo-body-2-normal-bold',
  small: 'h-dimension-32 gap-4 rounded-8 px-12 typo-label-1-normal-bold',
};

// Primary 의 Large · Medium 에만 있는 시안 모양 — 왼쪽 아래에서 번지는 밝은 주황(불투명도 80%). 눌리면 색 단계가 바뀌고, 꺼진 버튼에는 그리지 않는다
// ⚠️ C-56 예외: 그라데이션 색 · 반지름(너비 60% · 높이 160%)은 시안에 토큰이 없다(Figma 채움 값 그대로)
const PRIMARY_GRADIENT_CLASS =
  'enabled:bg-[radial-gradient(60%_160%_at_0%_100%,rgb(255_138_102/0.8)_0%,rgb(255_106_69/0.8)_35%,rgb(255_69_36/0)_90%)] enabled:active:bg-[radial-gradient(60%_160%_at_0%_100%,rgb(255_122_87/0.8)_0%,rgb(245_90_54/0.8)_35%,rgb(232_58_27/0)_90%)]';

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
        variant === 'primary' && size !== 'small' && PRIMARY_GRADIENT_CLASS,
        className,
      )}
      {...props}
    />
  );
}
