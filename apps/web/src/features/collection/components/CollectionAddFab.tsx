'use client';

/**
 * 컬렉션 첫 화면 오른쪽 아래의 + 버튼 — 담기 메뉴를 연다 (시안 4694:9770, #379). 목록에는 두지 않는다.
 * 진행 상황 배너가 있으면 배너는 하단 탭 위 16, 버튼은 그 위 8 에 놓인다(시안 `대시보드 · 가져오기 진행 배너` 5804:28908, #439).
 */
import type { ReactNode } from 'react';

import { ABOVE_BOTTOM_NAV } from '@/components/bottom-navigation/utils';
import { Fab } from '@/components/fab/Fab';
import { useCollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { cn } from '@/lib/cn';

interface CollectionAddFabProps {
  /** 버튼 아래에 놓을 진행 상황 배너 — 보여 줄 담기가 없으면 아무것도 그리지 않는 컴포넌트 */
  banner?: ReactNode;
}

export function CollectionAddFab({ banner }: CollectionAddFabProps) {
  const addMenu = useCollectionAddMenu();

  return (
    // 떠 있는 배너가 화면 맨 아래의 [전체보기]를 가리지 않게, 배너가 있을 때만 끝까지 내린 자리에 여백을 더한다
    <div className="has-data-import-banner:pb-80">
      {/* 하단 탭 위 20 — 시안 값(`ABOVE_BOTTOM_NAV`).
          앱 화면 칸 오른쪽 끝에 맞추려고 칸 폭의 자리를 깔고, 자리는 누르기를 뒤로 흘린다. 키보드가 열리면 하단 탭처럼 숨긴다 */}
      <div
        className={cn(
          'pointer-events-none fixed inset-x-0 z-10 mx-auto flex max-w-md flex-col items-end gap-8 px-20 in-data-keyboard-open:hidden',
          ABOVE_BOTTOM_NAV.fabBottom,
        )}
      >
        <Fab
          variant="primary"
          aria-label="담기 메뉴 열기"
          aria-haspopup="dialog"
          aria-expanded={addMenu.isOpen}
          onClick={addMenu.open}
          // 토스트가 이 버튼을 덮지 않고 위에 뜬다(하단 기준선, 시안 Toast 공통 규칙)
          data-bottom-bar
          className="pointer-events-auto"
        />
        {/* 버튼만 있을 때의 자리(20)보다 4 아래라 하단 탭 위 16 이 된다. 배너가 없으면 빈 칸을 숨겨 간격도 남기지 않는다 */}
        <div className="pointer-events-auto -mb-4 w-full empty:hidden">
          {banner}
        </div>
      </div>
    </div>
  );
}
