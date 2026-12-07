/**
 * ⚠️ 임시 시안 값 — 시안 `Divider/Divider` 가 디자인 시스템에 등록되면 맞춘다(결정 기록 0008).
 * 쓰인 변형(Vertical=False)만 옮겼다.
 * - Thick: 높이 12 · `Background/Neutral/Secondary`(= gray-0). 구역을 나누는 굵은 띠(마이페이지)
 * - Normal: 1px 선 · `color/divider` — 디자인 시스템 시안에 Divider 세트는 없고, 색만 시안 토큰(Bottom Navigation 위 선)에 맞췄다. 목록 사이 얇은 선(가입 동의 "모두 동의" 아래)
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

type DividerVariant = 'thick' | 'normal';

interface DividerProps extends Omit<ComponentProps<'hr'>, 'children'> {
  /** 옛 시안 `Divider/Divider` 기본 변형 Variant=Normal */
  variant?: DividerVariant;
}

const VARIANT_CLASS: Record<DividerVariant, string> = {
  thick: 'h-12 border-0 bg-gray-0',
  normal: 'border-0 border-t border-divider',
};

export function Divider({
  variant = 'normal',
  className,
  ...props
}: DividerProps) {
  return (
    <hr
      className={cn('shrink-0', VARIANT_CLASS[variant], className)}
      {...props}
    />
  );
}
