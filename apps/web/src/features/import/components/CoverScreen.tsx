'use client';

import type { ReactNode } from 'react';

import { AppBar } from '@/components/app-bar/AppBar';
import {
  type ModalDialogMotion,
  useModalDialog,
} from '@/components/dialog/useModalDialog';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';

// 첫 포커스는 화면 자체로 — 열자마자 뒤로 가기 버튼에 포커스 테두리가 그려지지 않게. 여닫는 움직임은 시안에 없다
const SCREEN_MOTION: ModalDialogMotion = {
  enter: (screen) => screen.focus({ preventScroll: true }),
  exit: () => null,
};

interface CoverScreenProps {
  open: boolean;
  /** 화면 이름이 되는 제목의 id */
  'aria-labelledby'?: string;
  /** 제목이 없는 화면의 이름 */
  'aria-label'?: string;
  /** 왼쪽 위 · 기기 뒤로 가기 · Esc */
  onBack: () => void;
  children: ReactNode;
}

/**
 * 보던 화면을 통째로 덮는 화면 — 고른 이미지는 주소로 넘길 수 없어 페이지 대신 모달 `<dialog>` 로 연다.
 * 기기 뒤로 가기 · Esc 는 `useModalDialog` 가 맡는다.
 */
export function CoverScreen({
  open,
  'aria-labelledby': labelledBy,
  'aria-label': label,
  onBack,
  children,
}: CoverScreenProps) {
  const { ref, handleCancel, handleClose } = useModalDialog(
    open,
    onBack,
    SCREEN_MOTION,
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-label={label}
      onCancel={handleCancel}
      onClose={handleClose}
      tabIndex={-1}
      // 폭과 양옆 색은 앱 화면 칸(`app/layout.tsx` 의 max-w-md · gray-100)과 같다
      className="mx-auto my-0 h-dvh max-h-none w-full max-w-md flex-col bg-white outline-none backdrop:bg-gray-100 open:flex"
    >
      <AppBar
        leading={
          <IconButton
            variant="ghost"
            icon={CaretLeftIcon}
            aria-label="뒤로 가기"
            onClick={onBack}
          />
        }
      />
      {children}
    </dialog>
  );
}
