'use client';

import Image from 'next/image';

import {
  type ModalDialogMotion,
  useModalDialog,
} from '@/components/dialog/useModalDialog';
import { XIcon } from '@/components/icons/XIcon';
import type { LoadedImage } from '@/features/collection/load-image';
import { useImageZoom } from '@/features/collection/useImageZoom';
import { viewerImageWidth } from '@/features/collection/utils';

interface CollectionImageViewerProps {
  image: LoadedImage;
  /** 화면 낭독기가 읽을 이미지 이름 — 저장물 제목 */
  alt: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// 첫 포커스를 창 자체에 둔다 — 그대로 두면 X 나 스크롤되는 틀이 받아, 눌러서 열어도 포커스 테두리가 보인다
const VIEWER_MOTION: ModalDialogMotion = {
  enter: (dialog) => dialog.focus({ preventScroll: true }),
  exit: () => null,
};

/**
 * 담은 이미지를 검은 화면에 크게 보여 준다 (IMPORT-09, 시안 "저장물 상세 · 이미지 크게보기"). X 나 기기의 뒤로 가기로 닫는다.
 * X 는 스크롤해도 그대로 있다. 넓은 창에서도 앱 칸(`max-w-md`)에 가두지 않고 창 전체를 쓴다 — 상세의 이미지보다 커야 해서다.
 * 시안은 상태 표시줄까지 이미지가 깔리지만, 앱의 웹뷰는 그 아래부터 시작한다(결정 기록 0019). 이미지와 나뉘어 있어
 * 시안의 위쪽 그라데이션은 두지 않는다(디자인 답변 12/29).
 */
export function CollectionImageViewer({
  image,
  alt,
  open,
  onOpenChange,
}: CollectionImageViewerProps) {
  const { ref, handleCancel, handleClose } = useModalDialog(
    open,
    onOpenChange,
    VIEWER_MOTION,
  );
  const { frameRef, imageRef } = useImageZoom();

  return (
    <dialog
      ref={ref}
      aria-label="이미지 크게 보기"
      onCancel={handleCancel}
      onClose={handleClose}
      // 첫 포커스 자리일 뿐이라 Tab 순서에 넣지 않고 테두리도 그리지 않는다(C-43 — X 는 제 테두리를 그린다)
      tabIndex={-1}
      className="h-dvh max-h-none w-full max-w-none overflow-hidden bg-black outline-none"
    >
      <div
        ref={frameRef}
        className="flex size-full touch-pan-x touch-pan-y overflow-auto overscroll-none"
        style={{ containerType: 'size' }}
      >
        {/* 틀보다 작으면 가운데, 크면 왼쪽 위부터 스크롤된다(`m-auto`) */}
        <Image
          ref={imageRef}
          src={image.src}
          alt={alt}
          width={image.width}
          height={image.height}
          unoptimized
          referrerPolicy="no-referrer"
          loading="eager"
          decoding="sync"
          draggable={false}
          className="m-auto h-auto max-w-none shrink-0"
          style={{ width: viewerImageWidth(image) }}
        />
      </div>
      {/* ⚠️ C-56 예외: X 바탕은 시안의 검정 70% 와 배경 흐림 20(CSS 로 절반) — 토큰이 없다 */}
      <button
        type="button"
        aria-label="닫기"
        onClick={() => onOpenChange(false)}
        className="absolute top-4 left-8 flex size-dimension-48 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-[10px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
      >
        <XIcon className="size-dimension-24" />
      </button>
    </dialog>
  );
}
