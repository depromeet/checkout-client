/**
 * 서비스 하단 탭 — 공용 `BottomNavigation` 에 탭 셋을 잇고 지금 탭을 켠다.
 * 어느 화면에서 보일지는 부르는 쪽(`CurrentTabBottomNav`)이 정한다.
 * 순서 · 이름은 PRD COMMON-06("왼쪽부터 컬렉션 · 챗봇 · 가져오기", 탭 이름 "컬렉션") — 디자인 시스템 시안 `Bottom Navigation` 과 같다.
 * 켜짐 · 꺼짐은 같은 아이콘에 색만 바뀐다(`BottomNavItem`).
 */
import type { ComponentType } from 'react';

import { BottomNavigation } from '@/components/bottom-navigation/BottomNavigation';
import { BottomNavItem } from '@/components/bottom-navigation/BottomNavItem';
import { DownloadSimpleIcon } from '@/components/icons/DownloadSimpleIcon';
import { FolderSimpleIcon } from '@/components/icons/FolderSimpleIcon';
import { SparkleIcon } from '@/components/icons/SparkleIcon';
import type { IconProps } from '@/components/icons/SvgIcon';
import { TAB_ROUTES, type TabRoute } from '@/features/navigation/utils';
import { ROUTES } from '@/lib/routes';

interface TabItem {
  label: string;
  icon: ComponentType<IconProps>;
}

const TAB_ITEMS: Record<TabRoute, TabItem> = {
  [ROUTES.collection]: { label: '컬렉션', icon: FolderSimpleIcon },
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
      // 토스트가 이 위에 뜬다(하단 기준선, 시안 Toast 공통 규칙)
      data-bottom-bar
      // 손가락으로 쓰는 기기에서 글 입력칸에 포커스가 있으면(키보드가 올라온 동안) 숨긴다 —
      // 입력칸이 키보드 바로 위에 붙고 대화 칸이 넓어진다(네이티브 앱 관례). 체크 · 라디오는 키보드가 없어 빼고, 마우스 화면은 그대로 둔다
      className="sticky bottom-0 pointer-coarse:[body:has(:is(textarea,input:not([type=checkbox],[type=radio])):focus)_&]:hidden"
    >
      {TAB_ROUTES.map((route) => (
        <BottomNavItem key={route} href={route} icon={TAB_ITEMS[route].icon}>
          {TAB_ITEMS[route].label}
        </BottomNavItem>
      ))}
    </BottomNavigation>
  );
}
