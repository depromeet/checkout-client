/**
 * 시안 `Mini Toast` (1팀 파일 Design System 페이지) 를 따른다 — 입력창 위 등에서 짧게 띄우는 작은 안내.
 * 시안 속성 Style → `variant` — React `style` 속성과 겹쳐 이름을 바꿨다(C-57). Dark · Light 는 높이 32, Info(입력 한도 등 안내)는 36.
 * 너비는 내용에 맞춰 늘어난다. 글자 앞 아이콘(시안 "아이콘 on-off" · Chat Input Limit 의 경고 아이콘)은 `icon` 컴포넌트로 받고
 * 크기는 여기서 `dimension/16` 으로 정한다(C-59). 시안 세트에는 아이콘이 없고 아이콘을 넣은 예는 Chat Input Limit
 * (`Icon/warning-circle` Fill=True · `foreground/negative/primary`) 하나뿐이라 그 모양 · 색으로 그린다.
 * 쓰는 토큰: `radius/full` · `spacing/12` · `spacing/6` · 높이 `dimension/32` · `dimension/36` · `Shadow/Normal/Small`(Dark · Light),
 * 색 Dark `gray/900` · `white` / Light `white` · `white` · `gray/700` / Info `secondary/50` · `secondary/500` / 아이콘 `foreground/negative/primary`.
 */
import type { ComponentType, ReactNode } from 'react';

import type { FillIconProps } from '@/components/icons/SvgIcon';
import { cn } from '@/lib/cn';

type MiniToastVariant = 'dark' | 'light' | 'info';

interface MiniToastProps {
  /** 시안 기본 변형 Style=Dark */
  variant?: MiniToastVariant;
  /** 글자 앞 아이콘 — 시안 "아이콘 on-off" 자리. Fill=True 로 그린다 */
  icon?: ComponentType<FillIconProps>;
  children: ReactNode;
  className?: string;
}

const VARIANT_CLASS: Record<MiniToastVariant, string> = {
  dark: 'h-dimension-32 bg-gray-900 typo-label-2-medium text-white shadow-normal-small',
  // ⚠️ C-56 예외: 유리 바탕 흰 80% 는 시안에 색 토큰이 없어 원색 `white` 에 투명도를 준다(Chat Input 과 같음)
  light:
    'h-dimension-32 border border-white bg-white/80 typo-label-2-medium text-gray-700 shadow-glass-clear backdrop-blur-glass-clear',
  info: 'h-dimension-36 bg-secondary-50 typo-body-2-normal-medium text-secondary-500',
};

export function MiniToast({
  variant = 'dark',
  icon: Icon,
  children,
  className,
}: MiniToastProps) {
  return (
    <div
      role="status"
      className={cn(
        'inline-flex shrink-0 items-center gap-6 rounded-full px-12',
        VARIANT_CLASS[variant],
        className,
      )}
    >
      {Icon !== undefined && (
        <Icon
          fill
          className="size-dimension-16 shrink-0 text-foreground-negative-primary"
        />
      )}
      {children}
    </div>
  );
}
