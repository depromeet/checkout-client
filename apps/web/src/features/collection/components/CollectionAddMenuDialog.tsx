'use client';

/**
 * 담기 메뉴 — 시안 `IMPORT-01 · 담기 메뉴 · 대시보드에서 열림`(4694:9871).
 * 딤이 하단 탭까지 덮고 바깥을 누르지 못하는 메뉴라 네이티브 모달 `<dialog>` 로 연다 — Esc · 기기 뒤로 가기 · 포커스 가두기를 시트와 같이 쓴다(`useModalDialog`).
 * 창을 앱 화면 칸만큼 키우고 버튼을 오른쪽 아래에 쌓아, X 버튼이 + 버튼과 같은 자리에 온다. 버튼이 아닌 곳을 누르면 닫는다.
 */
import type { MouseEvent } from 'react';

import { ABOVE_BOTTOM_NAV } from '@/components/bottom-navigation/utils';
import {
  type ModalDialogMotion,
  useModalDialog,
} from '@/components/dialog/useModalDialog';
import { Fab } from '@/components/fab/Fab';
import { FabAction } from '@/components/fab-action/FabAction';
import { ImportAppStack } from '@/features/bulk-import/components/ImportAppStack';
import { cn } from '@/lib/cn';

// 첫 포커스는 메뉴 자체로 — 사파리는 손가락으로 열어도 첫 버튼에 포커스 테두리를 그린다(`BottomSheet` 와 같다). 여닫는 움직임은 시안에 없다
const MENU_MOTION: ModalDialogMotion = {
  enter: (menu) => menu.focus({ preventScroll: true }),
  exit: () => null,
};

interface CollectionAddMenuDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectLink: () => void;
  onSelectApp: () => void;
  onSelectImage: () => void;
  /** 아직 쓸 수 없는 담기를 숨길지 — 앱에서 가져오기는 다음 화면이 없고, 이미지로 담기는 서버가 운영에서 API 를 켜기 전이다. 쓸 수 있게 되면 그 버튼을 조건 밖으로 옮긴다 */
  hideUnfinished: boolean;
}

export function CollectionAddMenuDialog({
  open,
  onOpenChange,
  onSelectLink,
  onSelectApp,
  onSelectImage,
  hideUnfinished,
}: CollectionAddMenuDialogProps) {
  const { ref, handleCancel, handleClose } = useModalDialog(
    open,
    onOpenChange,
    MENU_MOTION,
  );

  // 딤(::backdrop)과 창의 빈 곳은 모두 dialog 자신이 눌린 것으로 온다
  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onOpenChange(false);
  };

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- 딤 누르기 닫기는 키보드에서 Esc(cancel)가 같은 일을 한다
    <dialog
      ref={ref}
      aria-label="담기 메뉴"
      onCancel={handleCancel}
      onClose={handleClose}
      onClick={handleBackdropClick}
      tabIndex={-1}
      // 폭은 앱 화면 칸(`app/layout.tsx` 의 max-w-md)과 같다. 아래 여백은 + 버튼 자리(`CollectionAddMenu`)와 같은 하단 탭 위 20 이다
      className={cn(
        'mx-auto my-0 h-dvh max-h-none w-full max-w-md flex-col items-end justify-end gap-8 bg-transparent px-20 outline-none backdrop:bg-black/60 open:flex',
        ABOVE_BOTTOM_NAV.fabPaddingBottom,
      )}
    >
      {!hideUnfinished && (
        <>
          <FabAction leading={<ImportAppStack />} onClick={onSelectApp}>
            앱에서 가져오기
          </FabAction>
          <FabAction onClick={onSelectImage}>이미지로 담기</FabAction>
        </>
      )}
      <FabAction onClick={onSelectLink}>링크로 담기</FabAction>
      <Fab
        variant="close"
        aria-label="담기 메뉴 닫기"
        onClick={() => onOpenChange(false)}
      />
    </dialog>
  );
}
