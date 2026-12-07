/**
 * 서비스 하단 탭 — 공용 `BottomNavigation` 에 탭 셋을 잇고 지금 탭을 켠다.
 * 어느 화면에서 보일지는 부르는 쪽(`CurrentTabBottomNav`)이 정한다.
 * 순서 · 이름은 PRD COMMON-06("왼쪽부터 컬렉션 · 챗봇 · 가져오기", 탭 이름 "컬렉션") — 디자인 시스템 시안 `Bottom Navigation` 과 같다.
 * 아이콘은 시안 그대로(squares-four · sparkle · download-simple). 켜짐 · 꺼짐은 같은 아이콘에 색만 바뀐다(`BottomNavItem`).
 */
import type { ComponentType } from 'react';

import { BottomNavigation } from '@/components/bottom-navigation/BottomNavigation';
import { BottomNavItem } from '@/components/bottom-navigation/BottomNavItem';
import { DownloadSimpleIcon } from '@/components/icons/DownloadSimpleIcon';
import { SparkleIcon } from '@/components/icons/SparkleIcon';
import { SquaresFourIcon } from '@/components/icons/SquaresFourIcon';
import type { IconProps } from '@/components/icons/SvgIcon';
import { TAB_ROUTES, type TabRoute } from '@/features/navigation/utils';
import { ROUTES } from '@/lib/routes';

interface TabItem {
  label: string;
  icon: ComponentType<IconProps>;
}

const TAB_ITEMS: Record<TabRoute, TabItem> = {
  [ROUTES.collection]: { label: '컬렉션', icon: SquaresFourIcon },
  [ROUTES.chat]: { label: '챗봇', icon: SparkleIcon },
  [ROUTES.import]: { label: '가져오기', icon: DownloadSimpleIcon },
};

interface AppBottomNavProps {
  /** 지금 탭 */
  activeTab: TabRoute;
}

export function AppBottomNav({ activeTab }: AppBottomNavProps) {
  return (
    <BottomNavigation
      aria-label="하단 탭"
      value={activeTab}
      className="sticky bottom-0"
    >
      {TAB_ROUTES.map((route) => (
        <BottomNavItem key={route} href={route} icon={TAB_ITEMS[route].icon}>
          {TAB_ITEMS[route].label}
        </BottomNavItem>
      ))}
    </BottomNavigation>
  );
}
