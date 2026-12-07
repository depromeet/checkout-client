/**
 * 디자인 시스템 시안(Depromeet19 Design System · 🧩 Components) `Badge` 세트를 따른다.
 * 변형: Size(Small 18 · Medium 20 · Large 24 · XLarge 32) × Variant(Solid · Tonal · Outlined) × Color(Neutral · Primary · Secondary · Negative) · 앞 아이콘 on-off.
 * 기본값은 시안 세트의 기본 변형(Size=Small, Variant=Solid, Color=Neutral) — 그 변형을 쓸 때는 props 를 적지 않는다(C-57).
 * 앞 아이콘은 `icon` 컴포넌트로 받고 크기는 여기서 정한다(C-59) — 시안 `Leading Icon` 레이어 Small · Medium 12 · Large 14 · XLarge 16.
 * 토큰: 반경 `badge/radius-small`(12/7 16:13 시안은 네 크기 모두 small 을 건다 — medium 6 · large 8 은 토큰만 있다) · 높이 `dimension/18~32` · 좌우 `spacing/6 · 8 · 12` · 사이 `spacing/2 · 4`,
 * 글자 Small `Caption 2/Bold` · Medium `Caption 1/Bold` · Large `Label 2/Bold` · XLarge `Label 1 Normal/Bold`.
 * 색은 Variant × Color 표(`TONE_CLASS`) — 시안 칸마다 걸린 `color/*` 토큰 그대로.
 */
import type { ComponentProps, ComponentType } from 'react';

import type { IconProps } from '@/components/icons/SvgIcon';
import { cn } from '@/lib/cn';

type BadgeSize = 'small' | 'medium' | 'large' | 'xlarge';
type BadgeVariant = 'solid' | 'tonal' | 'outlined';
type BadgeColor = 'neutral' | 'primary' | 'secondary' | 'negative';

interface BadgeProps extends Omit<ComponentProps<'span'>, 'color'> {
  /** 시안 기본 변형 Size=Small */
  size?: BadgeSize;
  /** 시안 기본 변형 Variant=Solid */
  variant?: BadgeVariant;
  /** 시안 기본 변형 Color=Neutral */
  color?: BadgeColor;
  /** 글자 앞 아이콘 (시안 "앞 아이콘 on-off") — 없으면 그리지 않는다 */
  icon?: ComponentType<IconProps>;
}

const SIZE_CLASS: Record<BadgeSize, string> = {
  small: 'h-dimension-18 gap-2 px-6 typo-caption-2-bold',
  medium: 'h-dimension-20 gap-2 px-6 typo-caption-1-bold',
  large: 'h-dimension-24 gap-2 px-8 typo-label-2-bold',
  xlarge: 'h-dimension-32 gap-4 px-12 typo-label-1-normal-bold',
};

const ICON_SIZE_CLASS: Record<BadgeSize, string> = {
  small: 'size-dimension-12',
  medium: 'size-dimension-12',
  large: 'size-dimension-14',
  xlarge: 'size-dimension-16',
};

const TONE_CLASS: Record<BadgeVariant, Record<BadgeColor, string>> = {
  solid: {
    neutral: 'bg-inverse-bg text-inverse-text',
    primary: 'bg-accent text-on-accent',
    secondary: 'bg-secondary-strong text-on-secondary',
    negative: 'bg-negative text-on-status',
  },
  tonal: {
    neutral: 'bg-fill-tonal text-text-neutral',
    primary: 'bg-primary-subtle text-primary-text',
    secondary: 'bg-secondary-subtle text-secondary-text',
    negative: 'bg-negative-surface text-negative-strong',
  },
  outlined: {
    neutral: 'border border-border-strong text-text-neutral',
    primary: 'border border-accent text-primary-text',
    secondary: 'border border-secondary text-secondary-text',
    negative: 'border border-border-negative text-negative-strong',
  },
};

export function Badge({
  size = 'small',
  variant = 'solid',
  color = 'neutral',
  icon: Icon,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-badge-radius-small',
        SIZE_CLASS[size],
        TONE_CLASS[variant][color],
        className,
      )}
      {...props}
    >
      {Icon !== undefined && <Icon className={ICON_SIZE_CLASS[size]} />}
      {children}
    </span>
  );
}
