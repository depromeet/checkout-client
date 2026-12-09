'use client';

/**
 * 저장물 상세 오른쪽 위 ⋯ 더보기 — 메뉴의 '저장물 삭제'를 누르면 삭제 확인 창이 열린다 (PRD COMMON-02).
 * 창은 시안 "저장물 삭제 확인"(제목 · 설명 왼쪽, 오른쪽에 [취소] Text · [삭제] Negative)을 공용 `Dialog` 로 그린다.
 * 지우면 상세에 들어오기 전 화면으로 돌아가고, 토스트는 화면을 옮겨도 남도록 `CollectionDeleteToast` 가 띄운다.
 * ⚠️ 임시: 메뉴 판 · 칸은 시안을 받지 못해 공용 `Menu` · `MenuItem`(Destructive) 그대로 두고 폭은 시안 Menu 폭 200 이다.
 * ⚠️ 임시 문구: 삭제 실패 안내 "삭제에 실패했어요" 는 시안 · PRD 에 없어, 로그아웃 창처럼 창 설명 아래에 띄운다.
 * 404(이미 없는 저장물)는 여기서 알리지 않는다 — 상세가 없는 저장물로 정리하고 돌아간다(`CollectionItemDetail`)
 */
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { IconButton } from '@/components/icon-button/IconButton';
import { DotsThreeIcon } from '@/components/icons/DotsThreeIcon';
import { Menu } from '@/components/menu/Menu';
import { MenuItem } from '@/components/menu/MenuItem';
import { useDeleteItem } from '@/features/collection/collection-queries';
import { ApiError } from '@/lib/api/api-error';

interface CollectionItemDeleteMenuProps {
  itemId: number;
  backHref: string;
}

export function CollectionItemDeleteMenu({
  itemId,
  backHref,
}: CollectionItemDeleteMenuProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const {
    mutate: deleteItem,
    isPending,
    isSuccess,
    error,
    reset,
  } = useDeleteItem(itemId);
  // 성공하면 화면을 옮긴다 — 옮기는 사이 다시 누르지 못하게 성공 뒤에도 잠가 둔다
  const isLocked = isPending || isSuccess;
  const isFailed =
    error !== null && !(error instanceof ApiError && error.status === 404);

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

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    // 보내는 중에는 reset 하지 않는다 — reset 하면 mutate 의 onSuccess 가 끊겨 지웠는데 돌아가지 않는다
    if (!isPending) reset();
  };

  const handleChooseDelete = () => {
    setIsMenuOpen(false);
    handleDialogOpenChange(true);
  };

  const handleDelete = () => {
    deleteItem(undefined, { onSuccess: () => router.replace(backHref) });
  };

  return (
    <div ref={containerRef} className="relative">
      <IconButton
        variant="ghost"
        size="medium"
        icon={DotsThreeIcon}
        aria-label="더보기"
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        onClick={() => setIsMenuOpen((open) => !open)}
      />
      {isMenuOpen && (
        <Menu
          aria-label="더보기"
          // ⚠️ C-56 예외: 시안 Menu 폭 200 — 크기 토큰에 없다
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
            저장물 삭제
          </MenuItem>
        </Menu>
      )}
      <Dialog
        open={isDialogOpen}
        onOpenChange={handleDialogOpenChange}
        title="이 정보를 삭제할까요?"
        actions={
          // 시안은 버튼 둘이 글자 폭 그대로 오른쪽에 붙는다 — 공용 Double 은 반씩 늘려, Single 칸 하나에 오른쪽 정렬로 담는다
          <div className="flex justify-end gap-8">
            <Button
              variant="text"
              size="medium"
              disabled={isLocked}
              onClick={() => handleDialogOpenChange(false)}
            >
              취소
            </Button>
            <Button
              variant="negative"
              size="medium"
              disabled={isLocked}
              onClick={handleDelete}
            >
              삭제
            </Button>
          </div>
        }
      >
        삭제하면 컬렉션에서 다시 찾을 수 없어요.
        {isFailed && (
          <span
            role="alert"
            className="mt-8 block text-foreground-negative-primary"
          >
            삭제에 실패했어요
          </span>
        )}
      </Dialog>
    </div>
  );
}
