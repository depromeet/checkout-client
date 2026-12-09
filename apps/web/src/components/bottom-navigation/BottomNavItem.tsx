'use client';

/**
 * 시안 `Bottom Nav Item` (1팀 파일 Design System 페이지) 을 따른다 — `Bottom Navigation` 안의 탭 칸 하나.
 * 시안 State(Active · Inactive)는 props 가 아니라 ARIA 상태로(C-57): 감싼 `BottomNavigation` 의 `value` 와 자기 `href` 가 같으면
 * `aria-current="page"` 를 건다(C-61). 세로 · 위 `spacing/4` · 아이콘 24 + 이름 사이 `spacing/4`.
 * Active: 이름 `Caption 2/Bold` · `gray/900` / Inactive: `Caption 2/Medium` · 이름 `gray/300` · 아이콘 `gray/200` — 아이콘은 둘 다 Fill=False 로 색만 바뀐다.
 * 아이콘은 `Icon/<이름>` 세트 컴포넌트로 받고 크기는 여기서 정한다(C-59).
 * 시안 설명의 "AI 뱃지 on-off" 는 그려진 변형이 없어 `trailing` 슬롯만 둔다 — 이름 뒤에 그대로 놓는다.
 * 꺼진 탭 글자(`gray/300`)는 시안 그대로 — 흰 바탕 대비 4.5:1 아래라 C-43 예외.
 */
import Link from 'next/link';
import type {
  ComponentProps,
  ComponentType,
  MouseEvent,
  ReactNode,
} from 'react';

import { useBottomNavigationValue } from '@/components/bottom-navigation/BottomNavigation';
import type { IconProps } from '@/components/icons/SvgIcon';
import { cn } from '@/lib/cn';

/** 손가락으로 쓰는 기기 — 입력 중 하단 탭 숨김(`AppBottomNav` 의 `pointer-coarse:`)과 같은 기준 */
const COARSE_POINTER = '(pointer: coarse)';

export interface BottomNavItemProps extends Omit<
  ComponentProps<typeof Link>,
  'href'
> {
  href: string;
  /** 시안 `Icon/<이름>` 세트 */
  icon: ComponentType<IconProps>;
  /** 이름 뒤 꾸밈 — 시안 AI 뱃지 자리 */
  trailing?: ReactNode;
}

export function BottomNavItem({
  href,
  icon: Icon,
  trailing,
  className,
  children,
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
    <li className="flex flex-1">
      <Link
        href={href}
        aria-current={isSelected ? 'page' : undefined}
        onContextMenu={handleContextMenu}
        className={cn(
          'flex flex-1 flex-col items-center gap-4 pt-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-900',
          isSelected
            ? 'typo-caption-2-bold text-gray-900'
            : 'typo-caption-2-medium text-gray-300',
          className,
        )}
        {...props}
      >
        {/* 꺼진 탭은 아이콘(gray-200)이 이름(gray-300)보다 옅다 */}
        <Icon
          className={cn('size-dimension-24', !isSelected && 'text-gray-200')}
        />
        {children}
        {trailing}
      </Link>
    </li>
  );
}
