'use client';

/**
 * 지금 주소가 탭 첫 화면일 때만 하단 탭을 둔다 — 루트 레이아웃은 서버라 주소를 못 읽어 여기서 가른다.
 * 루트 레이아웃에 있어 탭을 옮겨도 하단 탭이 다시 그려지지 않는다.
 */
import { usePathname } from 'next/navigation';

import { AppBottomNav } from '@/features/navigation/components/AppBottomNav';
import { toActiveTab } from '@/features/navigation/utils';

export function CurrentTabBottomNav() {
  const activeTab = toActiveTab(usePathname());

  return activeTab !== null && <AppBottomNav activeTab={activeTab} />;
}
