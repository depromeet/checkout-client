/**
 * 시안 `FAB` (Depromeet19 Design System · 🧩 Components) 을 따른다 — 채팅에서 최신 메시지로 내려가는 떠 있는 버튼.
 * 시안 속성은 같은 이름의 props 로(C-57): Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다.
 * Icon(40 정사각, 글자 없음 → `aria-label` 필수) · Extended(아이콘 + 글자 `children`). 기본은 시안 기본 변형 Icon.
 * State 는 props 가 아니라 브라우저 상태로: Pressed → `active:`. 시안에 Disabled 는 없다.
 * 아이콘은 시안 기본값인 아래 화살표(`Icon/arrow-down`)를 쓰고, 다른 아이콘이 필요하면 `icon` 으로 바꾼다(C-59).
 * 시안 설명의 "새 메시지 점 on-off" 는 점의 위치 · 크기가 시안 노드에 없어 아직 만들지 않았다.
 * 쓰는 토큰: `dimension/40` · `fab/radius` · `spacing/4 · 12 · 16`, 색 `color/bg` · `color/border` · `color/text-strong` · 눌림 `color/fill-pressed`,
 * 그림자 `Shadow/Normal/Small`, 글자 `Label 1 Normal/Medium`.
 */
import type { ComponentProps, ComponentType, ReactNode } from 'react';

import { ArrowDownIcon } from '@/components/icons/ArrowDownIcon';
import type { IconProps } from '@/components/icons/SvgIcon';
import { cn } from '@/lib/cn';

export type FabVariant = 'icon' | 'extended';

interface FabBaseProps extends Omit<
  ComponentProps<'button'>,
  'children' | 'aria-label'
> {
  /** 안 주면 시안 기본 아이콘(아래 화살표) */
  icon?: ComponentType<IconProps>;
}

interface IconFabProps extends FabBaseProps {
  /** 시안 기본 변형 Type=Icon */
  variant?: 'icon';
  /** 아이콘만 보여서 화면 낭독기가 읽을 이름 (C-42) */
  'aria-label': string;
  children?: never;
}

interface ExtendedFabProps extends FabBaseProps {
  variant: 'extended';
  children: ReactNode;
  'aria-label'?: string;
}

export type FabProps = IconFabProps | ExtendedFabProps;

const BASE_CLASS =
  'inline-flex h-dimension-40 shrink-0 items-center justify-center rounded-fab-radius border border-border bg-bg text-text-strong shadow-normal-small focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong enabled:active:bg-fill-pressed';

const VARIANT_CLASS: Record<FabVariant, string> = {
  icon: 'w-dimension-40',
  extended: 'gap-4 pr-16 pl-12 typo-label-1-normal-medium',
};

export function Fab({
  variant = 'icon',
  icon: Icon = ArrowDownIcon,
  type = 'button',
  className,
  children,
  ...props
}: FabProps) {
  return (
    <button
      type={type}
      className={cn(BASE_CLASS, VARIANT_CLASS[variant], className)}
      {...props}
    >
      <Icon className="size-dimension-20" />
      {children}
    </button>
  );
}
