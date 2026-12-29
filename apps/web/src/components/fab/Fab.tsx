/**
 * 시안 `FAB` (1팀 파일 Design System 페이지) 을 따른다 — 화면 위에 떠 있는 버튼.
 * 시안 속성은 같은 이름의 props 로(C-57): Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다.
 * Icon(40 정사각, 글자 없음 → `aria-label` 필수) · Extended(아이콘 + 글자 `children`). 기본은 시안 기본 변형 Icon.
 * Primary(둥근 48 · `primary/500` · +) · Close(둥근 48 · `gray/900` · X)는 담기 메뉴를 여닫는 버튼이다(4807:26722 · 4807:26726) — 아이콘 24 · 그림자 `Shadow/Drop/Large`.
 * 둘의 눌림 색은 시안에 없어 `Button` 의 Primary · Action 을 따른다.
 * State 는 props 가 아니라 브라우저 상태로: Pressed → `active:`. 시안에 Disabled 는 없다.
 * 아이콘은 시안 기본값인 아래 화살표(`Icon/arrow-down`)를 쓰고, 다른 아이콘이 필요하면 `icon` 으로 바꾼다(C-59).
 * 시안 설명의 "새 메시지 점 on-off" 는 점의 위치 · 크기가 시안 노드에 없어 아직 만들지 않았다.
 * 쓰는 토큰: `dimension/40` · `radius/12` · `spacing/4 · 12 · 16`, 색 `white` · `gray/150` · `gray/900` · 눌림 `gray/50`,
 * 그림자 `Shadow/Normal/Small`, 글자 `Label 1 Normal/Medium`.
 */
import type { ComponentProps, ComponentType, ReactNode } from 'react';

import { ArrowDownIcon } from '@/components/icons/ArrowDownIcon';
import { PlusIcon } from '@/components/icons/PlusIcon';
import type { IconProps } from '@/components/icons/SvgIcon';
import { XIcon } from '@/components/icons/XIcon';
import { cn } from '@/lib/cn';

export type FabVariant = 'icon' | 'extended' | 'primary' | 'close';

interface FabBaseProps extends Omit<
  ComponentProps<'button'>,
  'children' | 'aria-label'
> {
  /** 안 주면 변형마다 시안 기본 아이콘 */
  icon?: ComponentType<IconProps>;
}

interface IconFabProps extends FabBaseProps {
  /** 시안 기본 변형 Type=Icon */
  variant?: 'icon' | 'primary' | 'close';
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
  'inline-flex shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2';

const SQUARE_CLASS =
  'h-dimension-40 rounded-12 border border-gray-150 bg-white text-gray-900 shadow-normal-small focus-visible:outline-gray-900 enabled:active:bg-gray-50';
const ROUND_CLASS =
  'size-dimension-48 rounded-full text-white drop-shadow-large';

const VARIANT_CLASS: Record<FabVariant, string> = {
  icon: cn(SQUARE_CLASS, 'w-dimension-40'),
  extended: cn(SQUARE_CLASS, 'gap-4 pr-16 pl-12 typo-label-1-normal-medium'),
  primary: cn(
    ROUND_CLASS,
    'bg-primary-500 focus-visible:outline-gray-900 enabled:active:bg-primary-600',
  ),
  // 어두운 딤 위에 놓여 포커스 테두리는 흰색으로 그린다(C-43)
  close: cn(
    ROUND_CLASS,
    'bg-gray-900 focus-visible:outline-white enabled:active:bg-gray-800',
  ),
};

const VARIANT_ICON: Record<FabVariant, ComponentType<IconProps>> = {
  icon: ArrowDownIcon,
  extended: ArrowDownIcon,
  primary: PlusIcon,
  close: XIcon,
};

const ICON_CLASS: Record<FabVariant, string> = {
  icon: 'size-dimension-20',
  extended: 'size-dimension-20',
  primary: 'size-dimension-24',
  close: 'size-dimension-24',
};

export function Fab({
  variant = 'icon',
  icon: Icon = VARIANT_ICON[variant],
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
      <Icon className={ICON_CLASS[variant]} />
      {children}
    </button>
  );
}
