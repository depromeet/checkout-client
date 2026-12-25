'use client';

/**
 * 시안 `Bottom Nav Item` (1팀 파일 Design System 페이지) 을 따른다 — `Bottom Navigation` 안의 탭 칸 하나.
 * 시안 State(Active · Inactive)는 props 가 아니라 ARIA 상태로(C-57): 감싼 `BottomNavigation` 의 `value` 와 자기 `href` 가 같으면
 * `aria-current="page"` 를 건다(C-61). 칸은 72×44 알약(좌우 `spacing/24` · 위아래 `spacing/10` · 모서리 `radius/full`)에 아이콘 24 하나다.
 * 칸에 글자는 없다 — 탭 이름은 `aria-label` 로 받아 화면 낭독기에만 읽힌다(C-58).
 * Active: 바탕 `gray/50` · 아이콘 Fill=True · `gray/900` / Inactive: 바탕 없음 · Fill=False · `gray/200`. Fill=True 가 없는 세트는 색만 바뀐다.
 * 아이콘은 `Icon/<이름>` 세트 컴포넌트로 받고 크기는 여기서 정한다(C-59).
 */
import Link from 'next/link';
import type { ComponentProps, ComponentType, MouseEvent } from 'react';

import { useBottomNavigationValue } from '@/components/bottom-navigation/BottomNavigation';
import type { FillIconProps } from '@/components/icons/SvgIcon';
import { cn } from '@/lib/cn';

/** 손가락으로 쓰는 기기 */
const COARSE_POINTER = '(pointer: coarse)';

export interface BottomNavItemProps extends Omit<
  ComponentProps<typeof Link>,
  'href' | 'aria-label' | 'children'
> {
  href: string;
  /** 탭 이름 — 칸에 글자가 없어 화면 낭독기가 읽을 이름 */
  'aria-label': string;
  /** 시안 `Icon/<이름>` 세트 — Fill=True 가 있으면 켜진 탭에서 그것으로 그린다 */
  icon: ComponentType<FillIconProps>;
}

export function BottomNavItem({
  href,
  icon: Icon,
  className,
  onContextMenu,
  ...props
}: BottomNavItemProps) {
  const isSelected = useBottomNavigationValue() === href;

  // 길게 누르면 Android(Chrome · 인앱)는 "새 탭에서 열기" 메뉴를 띄운다 — 손가락으로 쓰는 기기에서만 앱 탭처럼 막는다.
  // 마우스 화면의 오른쪽 클릭 메뉴(새 탭에서 열기 · 링크 복사)는 그대로 둔다. iOS 의 링크 미리보기는 globals.css 의 -webkit-touch-callout 이 막는다
  const handleContextMenu = (event: MouseEvent<HTMLAnchorElement>) => {
    if (window.matchMedia(COARSE_POINTER).matches) event.preventDefault();
    if (onContextMenu !== undefined) onContextMenu(event);
  };

  return (
    <li className="flex">
      <Link
        href={href}
        aria-current={isSelected ? 'page' : undefined}
        onContextMenu={handleContextMenu}
        className={cn(
          'flex items-center rounded-full px-24 py-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900',
          isSelected ? 'bg-gray-50 text-gray-900' : 'text-gray-200',
          className,
        )}
        {...props}
      >
        <Icon fill={isSelected} className="size-dimension-24" />
      </Link>
    </li>
  );
}
