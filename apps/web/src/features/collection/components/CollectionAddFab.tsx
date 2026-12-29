'use client';

/**
 * 컬렉션 첫 화면 오른쪽 아래의 + 버튼 — 담기 메뉴를 연다 (시안 4694:9770, #379). 목록에는 두지 않는다.
 */
import { ABOVE_BOTTOM_NAV } from '@/components/bottom-navigation/utils';
import { Fab } from '@/components/fab/Fab';
import { useCollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { cn } from '@/lib/cn';

export function CollectionAddFab() {
  const addMenu = useCollectionAddMenu();

  return (
    // 하단 탭 위 20 — 시안 값(`ABOVE_BOTTOM_NAV`).
    // 앱 화면 칸 오른쪽 끝에 맞추려고 칸 폭의 자리를 깔고, 자리는 누르기를 뒤로 흘린다. 키보드가 열리면 하단 탭처럼 숨긴다
    <div
      className={cn(
        'pointer-events-none fixed inset-x-0 z-10 mx-auto flex max-w-md justify-end px-20 in-data-keyboard-open:hidden',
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
    </div>
  );
}
