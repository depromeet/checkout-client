/**
 * 시안 `Menu Item` (Depromeet19 Design System · 🧩 Components) 을 따른다 — `Menu` 안의 칸 하나.
 * 시안 속성은 같은 이름의 props 로(C-57): Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다. Default(`color/text-strong`) · Destructive(`color/negative`).
 * State 는 props 가 아니라 브라우저 · ARIA 상태로: Pressed → `active:`(바탕 `color/fill-pressed`), Disabled → `disabled`(`color/disabled-fg`),
 * Selected → `aria-checked` — 주면 칸이 `menuitemradio` 가 되고, 켜지면 글자가 굵어지며 오른쪽에 `Icon/check` 20(`color/action`)이 붙는다.
 * 쓰는 토큰: 좌우 `spacing/16` · 사이 `spacing/8` · 글자 `Body 2 Normal/Regular`(Selected 는 Bold).
 */
import type { ComponentProps } from 'react';

import { CheckIcon } from '@/components/icons/CheckIcon';
import { cn } from '@/lib/cn';

export type MenuItemVariant = 'default' | 'destructive';

export interface MenuItemProps extends ComponentProps<'button'> {
  /** 시안 기본 변형 Type=Default */
  variant?: MenuItemVariant;
}

const VARIANT_CLASS: Record<MenuItemVariant, string> = {
  default: 'text-text-strong',
  destructive: 'text-negative',
};

export function MenuItem({
  variant = 'default',
  type = 'button',
  className,
  children,
  ...props
}: MenuItemProps) {
  return (
    <button
      type={type}
      role={props['aria-checked'] === undefined ? 'menuitem' : 'menuitemradio'}
      className={cn(
        // ⚠️ C-56 예외: 칸 높이 44 — 시안에 토큰이 없다
        'group flex h-[44px] w-full items-center gap-8 px-16 text-left typo-body-2-normal-regular focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-text-strong enabled:active:bg-fill-pressed disabled:text-disabled-fg aria-checked:typo-body-2-normal-bold',
        VARIANT_CLASS[variant],
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1">{children}</span>
      <CheckIcon className="hidden size-dimension-20 shrink-0 text-action group-aria-checked:block" />
    </button>
  );
}
