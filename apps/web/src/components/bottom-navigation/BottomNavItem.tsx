'use client';

/**
 * 시안 `Bottom Nav Item` (Depromeet19 Design System · 🧩 Components) 을 따른다 — `Bottom Navigation` 안의 탭 칸 하나.
 * 시안 State(Active · Inactive)는 props 가 아니라 ARIA 상태로(C-57): 감싼 `BottomNavigation` 의 `value` 와 자기 `href` 가 같으면
 * `aria-current="page"` 를 건다(C-61). 세로 · 위 `spacing/4` · 아이콘 24 + 이름 사이 3.
 * Active: 이름 `Caption 2/Bold` · `color/text-strong` / Inactive: `Caption 2/Medium` · `color/inactive` — 아이콘은 둘 다 Fill=False 로 색만 바뀐다(2026-12-07 16:13 시안).
 * 아이콘은 `Icon/<이름>` 세트 컴포넌트로 받고 크기는 여기서 정한다(C-59).
 * 시안 설명의 "AI 뱃지 on-off" 는 그려진 변형이 없어 `trailing` 슬롯만 둔다 — 이름 뒤에 그대로 놓는다.
 * 꺼진 탭 글자(`color/inactive`)는 시안 그대로 — 흰 바탕 대비 4.5:1 아래라 C-43 예외.
 */
import Link from 'next/link';
import type { ComponentProps, ComponentType, ReactNode } from 'react';

import { useBottomNavigationValue } from '@/components/bottom-navigation/BottomNavigation';
import type { IconProps } from '@/components/icons/SvgIcon';
import { cn } from '@/lib/cn';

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
  ...props
}: BottomNavItemProps) {
  const isSelected = useBottomNavigationValue() === href;

  return (
    <li className="flex flex-1">
      <Link
        href={href}
        aria-current={isSelected ? 'page' : undefined}
        className={cn(
          // ⚠️ C-56 예외: 아이콘과 이름 사이 3 — 시안에 토큰이 없다
          'flex flex-1 flex-col items-center gap-[3px] pt-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-text-strong',
          isSelected
            ? 'typo-caption-2-bold text-text-strong'
            : 'typo-caption-2-medium text-inactive',
          className,
        )}
        {...props}
      >
        <Icon className="size-dimension-24" />
        {children}
        {trailing}
      </Link>
    </li>
  );
}
