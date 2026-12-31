'use client';

/**
 * 담을 수 있는 장수보다 많이 골랐을 때 뺄 이미지를 고르는 화면 — 시안 `IMPORT-09 · 한 번에 가져오기 · 선택한 사진 한도 초과 시`(5422:8891 · 5422:9124).
 * 고른 이미지는 주소로 넘길 수 없어 페이지 대신 화면을 덮는 모달 `<dialog>` 로 연다 — 기기 뒤로 가기 · Esc 는 `useModalDialog` 가 맡는다.
 * 눌러도 목록에서 사라지지 않고 표시만 바뀐다. 제목의 개수는 처음 고른 개수 그대로이고, 버튼과 그 위 문구만 누를 때마다 바뀐다.
 * 제외 표시가 하나라도 있을 때 뒤로 가면 나갈지 묻는다(시안 5491:18408).
 */
import { useId, useState } from 'react';

import { AppBar } from '@/components/app-bar/AppBar';
import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import { Dialog } from '@/components/dialog/Dialog';
import {
  type ModalDialogMotion,
  useModalDialog,
} from '@/components/dialog/useModalDialog';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import { ImageExclusionItem } from '@/features/import/components/ImageExclusionItem';
import type { PreparedImage } from '@/features/import/import-image';
import { imagesExcludedMessage } from '@/features/import/utils';

// 첫 포커스는 화면 자체로 — 열자마자 뒤로 가기 버튼에 포커스 테두리가 그려지지 않게. 여닫는 움직임은 시안에 없다
const SCREEN_MOTION: ModalDialogMotion = {
  enter: (screen) => screen.focus({ preventScroll: true }),
  exit: () => null,
};

const NONE: ReadonlySet<number> = new Set();

export interface ImagePreview {
  prepared: PreparedImage;
  previewUrl: string;
}

interface ImageExclusionScreenProps {
  open: boolean;
  /** 고른 이미지 — 고른 순서대로 */
  images: readonly ImagePreview[];
  /** 담을 수 있는 장수 */
  limit: number;
  /** 담을 수 없어 먼저 뺀 장수 — 0 이 아니면 토스트로 알린다. 화면을 덮어 밖의 토스트는 가린다 */
  rejectedCount: number;
  onRejectedNoticeDone: () => void;
  /** 남긴 이미지를 담을 때 */
  onSave: (images: PreparedImage[]) => void;
  /** 담지 않고 나갈 때 */
  onClose: () => void;
}

export function ImageExclusionScreen({
  open,
  images,
  limit,
  rejectedCount,
  onRejectedNoticeDone,
  onSave,
  onClose,
}: ImageExclusionScreenProps) {
  const [excluded, setExcluded] = useState(NONE);
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false);
  const titleId = useId();

  const keptCount = images.length - excluded.size;
  const overCount = keptCount - limit;

  const handleLeave = () => {
    setIsLeaveDialogOpen(false);
    // 부모가 방문 기록을 걷으면 뒤로 가기로 와서, 표시가 남아 있으면 나갈지 또 묻는다
    setExcluded(NONE);
    onClose();
  };

  const handleBack = () => {
    // 기기 뒤로 가기는 열린 창 모두에 온다 — 확인 창이 떠 있으면 그 창만 닫는다
    if (isLeaveDialogOpen) return;
    if (excluded.size > 0) setIsLeaveDialogOpen(true);
    else onClose();
  };

  const { ref, handleCancel, handleClose } = useModalDialog(
    open,
    handleBack,
    SCREEN_MOTION,
  );

  const handleToggle = (index: number) => {
    const next = new Set(excluded);
    if (!next.delete(index)) next.add(index);
    setExcluded(next);
  };

  const handleSave = () => {
    const kept = images.filter((_, index) => !excluded.has(index));
    setExcluded(NONE);
    onSave(kept.map(({ prepared }) => prepared));
  };

  return (
    <>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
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
              onClick={handleBack}
            />
          }
        />
        <div className="flex flex-1 flex-col gap-40 px-20 py-24">
          <div className="flex flex-col gap-12">
            <h2 id={titleId} className="typo-heading-1-bold text-gray-850">
              이미지 {images.length}개 중 <br />
              <span className="text-primary-500">
                {images.length - limit}개
              </span>{' '}
              이상 제외해 주세요
            </h2>
            <p className="typo-body-1-normal-medium text-gray-400">
              누른 이미지는 이번에 담지 않아요.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {images.map(({ previewUrl }, index) => (
              <ImageExclusionItem
                key={previewUrl}
                src={previewUrl}
                order={index + 1}
                excluded={excluded.has(index)}
                onToggle={() => handleToggle(index)}
              />
            ))}
          </div>
        </div>
        {/* ⚠️ C-56 예외: 목록이 번지며 사라지는 위쪽 30 은 간격 토큰에 없다(시안 값) */}
        <Cta
          variant="vertical"
          background="gradient"
          safeArea
          data-bottom-bar
          className="sticky bottom-0 pt-[30px]"
        >
          <p
            aria-live="polite"
            className="py-4 text-center typo-label-1-normal-medium text-gray-400"
          >
            {limit}개까지 담을 수 있어요
            {overCount > 0 && (
              <>
                {' · '}
                <span className="text-foreground-negative-primary">
                  {overCount}개 초과
                </span>
              </>
            )}
          </p>
          <Button
            disabled={overCount > 0 || keptCount === 0}
            onClick={handleSave}
          >
            {keptCount}개 담기
          </Button>
        </Cta>
        {open && rejectedCount > 0 && (
          <FloatingToast onDone={onRejectedNoticeDone}>
            <Toast status="negative">
              {imagesExcludedMessage(rejectedCount)}
            </Toast>
          </FloatingToast>
        )}
      </dialog>
      <Dialog
        open={isLeaveDialogOpen}
        onOpenChange={setIsLeaveDialogOpen}
        variant="double"
        title="이미지를 담지 않고 나갈까요?"
        actions={
          <>
            <Button variant="secondary" size="medium" onClick={handleLeave}>
              나가기
            </Button>
            <Button size="medium" onClick={() => setIsLeaveDialogOpen(false)}>
              계속하기
            </Button>
          </>
        }
      >
        고른 이미지와 제외 표시가 모두 사라져요.
      </Dialog>
    </>
  );
}
