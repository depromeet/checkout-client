/**
 * 시안 `Mini Toast` (1팀 파일 Design System 페이지) 를 따른다 — 입력창 위 등에서 짧게 띄우는 작은 안내.
 * 시안 속성 Style → `variant` — React `style` 속성과 겹쳐 이름을 바꿨다(C-57). Dark · Light 는 높이 32, Info(입력 한도 등 안내)는 36.
 * 너비는 내용에 맞춰 늘어난다. 아이콘(시안 "아이콘 on-off")은 그려진 변형이 없어 글자 앞 `leading` 슬롯으로 받는다(C-59).
 * 쓰는 토큰: `radius/full` · `spacing/12` · `spacing/6` · 높이 `dimension/32` · `dimension/36` · `Shadow/Normal/Small`(Dark · Light),
 * 색 Dark `gray/900` · `white` / Light `white` · `white` · `gray/700` / Info `secondary/50` · `secondary/500`.
 */
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

type MiniToastVariant = 'dark' | 'light' | 'info';

interface MiniToastProps {
  /** 시안 기본 변형 Style=Dark */
  variant?: MiniToastVariant;
  /** 글자 앞 아이콘 — 시안 "아이콘 on-off" 자리 */
  leading?: ReactNode;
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
  leading,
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
      {leading}
      {children}
    </div>
  );
}
