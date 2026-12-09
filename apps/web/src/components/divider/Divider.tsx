/**
 * 시안 `Divider` (1팀 파일 Design System 페이지) 를 따른다 — 디자인 요소와 정보를 구분하는 가로 선.
 * 시안 속성 Variant → `variant`. Type=Vertical(1×16)은 쓰는 곳이 없어 아직 옮기지 않았다.
 * - Normal: 높이 1 · `gray/100`. 목록 사이 얇은 선(가입 동의 "모두 동의" 아래)
 * - Thick: 높이 8 · `gray/100`. 구역을 나누는 굵은 띠
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

type DividerVariant = 'thick' | 'normal';

interface DividerProps extends Omit<ComponentProps<'hr'>, 'children'> {
  /** 시안 기본 변형 Variant=Normal */
  variant?: DividerVariant;
}

const VARIANT_CLASS: Record<DividerVariant, string> = {
  thick: 'h-8 border-0 bg-gray-100',
  normal: 'border-0 border-t border-gray-100',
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
