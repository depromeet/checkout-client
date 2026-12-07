/**
 * 디자인 시스템 시안(Depromeet19 Design System · 🧩 Components) `Badge` 세트를 따른다.
 * 변형: Size(Small 18 · Medium 20 · Large 24 · XLarge 32) × Variant(Solid · Tonal · Outlined) × Color(Neutral · Primary · Secondary · Negative) · 앞 아이콘 on-off.
 * 앞 아이콘은 `leading` 슬롯으로 받는다(C-59) — 시안 세트에 아이콘이 켜진 칸이 없어 아이콘 크기는 쓰는 쪽이 정한다.
 * 토큰: 반경 `badge/radius-small`(12/7 16:13 시안은 네 크기 모두 small 을 건다 — medium 6 · large 8 은 토큰만 있다) · 높이 `dimension/18~32` · 좌우 `spacing/6 · 8 · 12` · 사이 `spacing/2 · 4`,
 * 글자 Small `Caption 2/Bold` · Medium `Caption 1/Bold` · Large `Label 2/Bold` · XLarge `Label 1 Normal/Bold`.
 * 색은 Variant × Color 표(`TONE_CLASS`) — 시안 칸마다 걸린 `color/*` 토큰 그대로.
 */
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

type BadgeSize = 'small' | 'medium' | 'large' | 'xlarge';
type BadgeVariant = 'solid' | 'tonal' | 'outlined';
type BadgeColor = 'neutral' | 'primary' | 'secondary' | 'negative';

interface BadgeProps extends Omit<ComponentProps<'span'>, 'color'> {
  size: BadgeSize;
  variant: BadgeVariant;
  color: BadgeColor;
  /** 글자 앞 아이콘 (시안 "앞 아이콘 on-off") */
  leading?: ReactNode;
}

const SIZE_CLASS: Record<BadgeSize, string> = {
  small: 'h-dimension-18 gap-2 px-6 typo-caption-2-bold',
  medium: 'h-dimension-20 gap-2 px-6 typo-caption-1-bold',
  large: 'h-dimension-24 gap-2 px-8 typo-label-2-bold',
  xlarge: 'h-dimension-32 gap-4 px-12 typo-label-1-normal-bold',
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
  size,
  variant,
  color,
  leading,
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
      {leading}
      {children}
    </span>
  );
}
