'use client';

/**
 * 저장물 상세 오른쪽 위 ⋯ 더보기 — 메뉴의 [정보 삭제]를 누르면 삭제 확인 창이 열린다 (PRD COMMON-02).
 * 메뉴는 시안 5804:27516 — ⋯ 버튼(48) 바로 아래, 오른쪽을 맞춘다.
 * 창은 시안 5804:27551 — 공용 `Dialog` Type=Double, [취소] Secondary · [삭제] Primary.
 * 지우면 상세에 들어오기 전 화면으로 돌아간다 — 앞 기록이 있으면 뒤로 가서 목록이 기록에 두 번 남지 않게 한다(`goBackOrReplace`). 실패하면 창을 닫는다 — 결과 토스트는 화면을 옮겨도 남도록 `CollectionReturnToast` 가 띄운다.
 * 메뉴도 창처럼 휴대폰 뒤로 가기로 메뉴만 닫힌다(`useModalHistory`) — [정보 삭제]로 확인 창을 열면 메뉴의 기록 칸을 창이 넘겨받는다.
 * 404(이미 없는 저장물)는 상세가 없는 저장물로 정리하고 돌아가 "정보를 찾을 수 없어요." 를 띄운다(`CollectionItemDetail`)
 */
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import {
  leaveModalHistory,
  useModalHistory,
} from '@/components/dialog/useModalHistory';
import { IconButton } from '@/components/icon-button/IconButton';
import { DotsThreeIcon } from '@/components/icons/DotsThreeIcon';
import type { IconProps } from '@/components/icons/SvgIcon';
import { Menu } from '@/components/menu/Menu';
import { MenuItem } from '@/components/menu/MenuItem';
import { useDeleteItem } from '@/features/collection/collection-queries';
import { cn } from '@/lib/cn';
import { goBackOrReplace } from '@/lib/history';

interface CollectionItemDeleteMenuProps {
  itemId: number;
  backHref: string;
}

// 위 막대의 아이콘은 시안대로 진하다 (시안 App Bar 5804:27612) — 뒤로 가기 · 북마크와 같다
const moreIcon = (props: IconProps) => (
  <DotsThreeIcon {...props} className={cn(props.className, 'text-gray-900')} />
);

export function CollectionItemDeleteMenu({
  itemId,
  backHref,
}: CollectionItemDeleteMenuProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { mutate: deleteItem, isPending, isSuccess } = useDeleteItem(itemId);
  // 성공하면 화면을 옮긴다 — 옮기는 사이 다시 누르지 못하게 성공 뒤에도 잠가 둔다
  const isLocked = isPending || isSuccess;

  useModalHistory(isMenuOpen, () => setIsMenuOpen(false));

  // 메뉴 밖을 누르면 닫는다 — 휴대폰 Safari 는 버튼을 눌러도 포커스가 가지 않아 blur 로는 알 수 없다
  useEffect(() => {
    if (!isMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        containerRef.current !== null &&
        !containerRef.current.contains(event.target)
      )
        setIsMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isMenuOpen]);

  const handleChooseDelete = () => {
    setIsMenuOpen(false);
    setIsDialogOpen(true);
  };

  const handleDelete = () => {
    deleteItem(undefined, {
      // 창이 쌓은 기록 칸을 먼저 걷어야 돌아간 화면에서 뒤로 가기가 지운 상세로 가지 않는다
      onSuccess: () =>
        leaveModalHistory(() => goBackOrReplace(router, backHref)),
      onError: () => setIsDialogOpen(false),
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <IconButton
        variant="ghost"
        size="large"
        icon={moreIcon}
        aria-label="더보기"
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        onClick={() => setIsMenuOpen((open) => !open)}
      />
      {isMenuOpen && (
        <Menu
          aria-label="더보기"
          // ⚠️ C-56 예외: 시안 메뉴 폭 200 — 크기 토큰에 없다
          className="absolute top-full right-0 z-10 w-[200px]"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setIsMenuOpen(false);
          }}
        >
          <MenuItem
            variant="destructive"
            autoFocus
            onClick={handleChooseDelete}
          >
            정보 삭제
          </MenuItem>
        </Menu>
      )}
      <Dialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        variant="double"
        title="이 정보를 삭제할까요?"
        actions={
          <>
            <Button
              variant="secondary"
              size="medium"
              disabled={isLocked}
              onClick={() => setIsDialogOpen(false)}
            >
              취소
            </Button>
            <Button size="medium" disabled={isLocked} onClick={handleDelete}>
              삭제
            </Button>
          </>
        }
      >
        삭제하면 컬렉션에서 다시 찾을 수 없어요.
      </Dialog>
    </div>
  );
}
