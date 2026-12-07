/**
 * 서비스 하단 탭 — 공용 `BottomNav` 에 탭 셋을 잇고 지금 탭을 켠다.
 * 어느 화면에서 보일지는 부르는 쪽(`CurrentTabBottomNav`)이 정한다.
 * 순서 · 이름은 PRD COMMON-06("왼쪽부터 컬렉션 · 챗봇 · 가져오기", 탭 이름 "컬렉션").
 * 켜진 아이콘(칠한 · 굵은 변형)은 시안에 챗봇만 있어 컬렉션 · 가져오기는 같은 규칙으로 고른 것이다.
 */
import type { ComponentType } from 'react';

import { BottomNav } from '@/components/bottom-nav/BottomNav';
import { BottomNavItem } from '@/components/bottom-nav/BottomNavItem';
import { BubbleFillIcon } from '@/components/icons/BubbleFillIcon';
import { BubbleIcon } from '@/components/icons/BubbleIcon';
import { BulbFillIcon } from '@/components/icons/BulbFillIcon';
import { BulbIcon } from '@/components/icons/BulbIcon';
import { PlusIcon } from '@/components/icons/PlusIcon';
import { PlusThickIcon } from '@/components/icons/PlusThickIcon';
import type { IconProps } from '@/components/icons/SvgIcon';
import { TAB_ROUTES, type TabRoute } from '@/features/navigation/utils';
import { ROUTES } from '@/lib/routes';

interface TabItem {
  label: string;
  icon: ComponentType<IconProps>;
  selectedIcon: ComponentType<IconProps>;
}

const TAB_ITEMS: Record<TabRoute, TabItem> = {
  [ROUTES.collection]: {
    label: '컬렉션',
    icon: BulbIcon,
    selectedIcon: BulbFillIcon,
  },
  [ROUTES.chat]: {
    label: '챗봇',
    icon: BubbleIcon,
    selectedIcon: BubbleFillIcon,
  },
  [ROUTES.import]: {
    label: '가져오기',
    icon: PlusIcon,
    selectedIcon: PlusThickIcon,
  },
};

interface AppBottomNavProps {
  /** 지금 탭 */
  activeTab: TabRoute;
}

export function AppBottomNav({ activeTab }: AppBottomNavProps) {
  return (
    <BottomNav
      aria-label="하단 탭"
      value={activeTab}
      className="sticky bottom-0"
    >
      {TAB_ROUTES.map((route) => (
        <BottomNavItem
          key={route}
          href={route}
          icon={TAB_ITEMS[route].icon}
          selectedIcon={TAB_ITEMS[route].selectedIcon}
        >
          {TAB_ITEMS[route].label}
        </BottomNavItem>
      ))}
    </BottomNav>
  );
}
