/**
 * 시안 `Mini Toast` (Depromeet19 Design System · 🧩 Components) 를 따른다 — 입력창 위 등에서 짧게 띄우는 작은 안내.
 * 시안 속성 Style → `variant` — React `style` 속성과 겹쳐 이름을 바꿨다(C-57). Dark · Light 는 높이 32, Info(입력 한도 등 안내)는 36.
 * 너비는 내용에 맞춰 늘어난다. 아이콘(시안 "아이콘 on-off")은 그려진 변형이 없어 글자 앞 `leading` 슬롯으로 받는다(C-59).
 * 쓰는 토큰: `mini-toast/radius` · `spacing/12` · `spacing/6` · 높이 `dimension/32` · `dimension/36` · `Shadow/Normal/Small`(Dark · Light),
 * 색 Dark `color/inverse-bg` · `color/inverse-text` / Light `color/bg` · `color/border` · `color/text-neutral` / Info `color/secondary-subtle` · `color/secondary-text`.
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
  dark: 'h-dimension-32 bg-inverse-bg typo-label-2-medium text-inverse-text shadow-normal-small',
  light:
    'h-dimension-32 border border-border bg-bg typo-label-2-medium text-text-neutral shadow-normal-small',
  info: 'h-dimension-36 bg-secondary-subtle typo-body-2-normal-medium text-secondary-text',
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
        'inline-flex shrink-0 items-center gap-6 rounded-mini-toast-radius px-12',
        VARIANT_CLASS[variant],
        className,
      )}
    >
      {leading}
      {children}
    </div>
  );
}
