'use client';

import { useRef } from 'react';

import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { ImageExclusionScreen } from '@/features/import/components/ImageExclusionScreen';
import type { PickedImage } from '@/features/import/useOverLimitImages';

interface ImagesOverLimitProps {
  images: readonly PickedImage[];
  limit: number;
  /** 브라우저가 미리보기를 그리지 못했을 때 */
  onPreviewError: (index: number) => void;
  /** 남긴 이미지를 담을 때 — 부모가 이 화면을 없앤다 */
  onSave: (images: PickedImage[]) => void;
  /** 담지 않고 나갈 때 — 부모가 이 화면을 없앤다 */
  onClose: () => void;
}

/** 담을 수 있는 장수보다 많이 골랐을 때 — 화면을 덮은 창이 쌓은 방문 기록을 먼저 걷고 담거나 나간다 */
export function ImagesOverLimit({
  images,
  limit,
  onPreviewError,
  onSave,
  onClose,
}: ImagesOverLimitProps) {
  // 방문 기록을 걷으면 뒤로 가기로도 와서 닫기가 한 번 더 불린다 — 두 번 나가지 않게 한다
  const isClosingRef = useRef(false);

  const closeThen = (next: () => void) => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    leaveModalHistory(next);
  };

  return (
    <ImageExclusionScreen
      images={images}
      limit={limit}
      onPreviewError={onPreviewError}
      onSave={(kept) => closeThen(() => onSave(kept))}
      onClose={() => closeThen(onClose)}
    />
  );
}
