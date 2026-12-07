/**
 * 디자인 시스템 시안(Depromeet19 Design System · 🧩 Components) `Badge Count` 세트를 따른다 — 알림 개수 · 새 소식 표시.
 * 변형: Type(Number · Dot) × Size(Small · Medium · Large). 시안 `Type` 은 HTML `type` 속성과 이름이 겹쳐 `variant` 로 받는다.
 * 기본값은 시안 세트의 기본 변형(Type=Number, Size=Small) — 그 변형을 쓸 때는 props 를 적지 않는다(C-57).
 * 토큰: 바탕 `color/accent` · 글자 `color/on-accent` · 반경 `radius/full`.
 * - Number: 높이 `dimension/16 · 18 · 20` · 좌우 `spacing/4 · 4 · 6` · 글자 `Caption 2/Bold` · `Caption 1/Bold` · `Label 2/Bold`. 한 자리일 때 시안이 원(폭 = 높이)이라 최소 폭을 높이와 같게 둔다.
 * - Dot: 6 · 8 · 10 원.
 * 큰 수(99+ 같은) 줄임 규칙은 시안에 없어 받은 숫자를 그대로 보인다.
 * 숫자 · 점만으로는 뜻이 없으니 쓰는 쪽이 옆 글자나 `aria-label` 로 무엇의 개수인지 알린다.
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

type BadgeCountSize = 'small' | 'medium' | 'large';

interface BadgeCountNumberProps extends ComponentProps<'span'> {
  /** 시안 기본 변형 Type=Number */
  variant?: 'number';
  /** 시안 기본 변형 Size=Small */
  size?: BadgeCountSize;
  children: number;
}

interface BadgeCountDotProps extends ComponentProps<'span'> {
  variant: 'dot';
  /** 시안 기본 변형 Size=Small */
  size?: BadgeCountSize;
  children?: never;
}

type BadgeCountProps = BadgeCountNumberProps | BadgeCountDotProps;

const NUMBER_SIZE_CLASS: Record<BadgeCountSize, string> = {
  small: 'h-dimension-16 min-w-16 px-4 typo-caption-2-bold',
  // ⚠️ C-56 예외: 최소 폭 18 — 시안에 토큰이 없다(높이 `dimension/18` 과 같은 값, `min-w-dimension-*` 클래스가 없음)
  medium: 'h-dimension-18 min-w-[18px] px-4 typo-caption-1-bold',
  large: 'h-dimension-20 min-w-20 px-6 typo-label-2-bold',
};

// 시안 Dot 크기에는 토큰이 걸려 있지 않다 — 같은 값의 간격 토큰(`spacing/6 · 8 · 10`)을 쓴다
const DOT_SIZE_CLASS: Record<BadgeCountSize, string> = {
  small: 'size-6',
  medium: 'size-8',
  large: 'size-10',
};

export function BadgeCount({
  variant = 'number',
  size = 'small',
  className,
  ...props
}: BadgeCountProps) {
  const sizeClass =
    variant === 'number' ? NUMBER_SIZE_CLASS[size] : DOT_SIZE_CLASS[size];

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-accent text-on-accent',
        sizeClass,
        className,
      )}
      {...props}
    />
  );
}
