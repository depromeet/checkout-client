'use client';

import { useRef, useState } from 'react';

import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { ImageExclusionScreen } from '@/features/import/components/ImageExclusionScreen';
import type { PreparedImage } from '@/features/import/import-image';
import {
  type ImagePreview,
  useClearImagesSavingOnLeave,
  useSaveImages,
} from '@/features/import/import-queries';

interface ImagesOverLimitProps {
  previews: readonly ImagePreview[];
  /** 담을 수 있는 이미지 전부 — 같은 이미지도 들어 있다 */
  images: readonly PreparedImage[];
  limit: number;
  /** 담을 수 없어 먼저 뺐지만 아직 알리지 않은 장수 */
  rejectedCount: number;
  onRejectedNoticeDone: () => void;
  /** 담지 않고 나갈 때 */
  onLeave: () => void;
}

/** 준비한 이미지가 담을 수 있는 장수보다 많을 때 — 뺄 것을 고르면 남은 것을 담고, 나가면 담지 않는다 */
export function ImagesOverLimit({
  previews,
  images,
  limit,
  rejectedCount,
  onRejectedNoticeDone,
  onLeave,
}: ImagesOverLimitProps) {
  const saveImages = useSaveImages();
  const [open, setOpen] = useState(true);
  // 방문 기록을 걷으면 뒤로 가기로도 와서 닫기가 한 번 더 불린다 — 두 번 나가지 않게 한다
  const isClosingRef = useRef(false);
  useClearImagesSavingOnLeave();

  /** 화면을 덮은 창이 쌓은 방문 기록을 먼저 걷고, 창을 닫은 뒤 `next` 를 한다 */
  const closeThen = (next: () => void) => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    leaveModalHistory(() => {
      setOpen(false);
      next();
    });
  };

  /** 남긴 이미지와, 그와 같아 보이지 않던 것까지 함께 담는다 — 담는 쪽이 중복을 빼고 몇 장인지 알린다 */
  const handleSave = (kept: PreparedImage[]) => {
    const keptHashes = new Set(kept.map(({ originalHash }) => originalHash));
    closeThen(() =>
      saveImages.mutate({
        kind: 'images',
        images: images.filter(({ originalHash }) =>
          keptHashes.has(originalHash),
        ),
      }),
    );
  };

  return (
    <ImageExclusionScreen
      open={open}
      images={previews}
      limit={limit}
      rejectedCount={rejectedCount}
      onRejectedNoticeDone={onRejectedNoticeDone}
      onSave={handleSave}
      onClose={() => closeThen(onLeave)}
    />
  );
}
