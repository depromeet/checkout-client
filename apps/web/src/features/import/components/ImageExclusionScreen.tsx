'use client';

/**
 * 담을 수 있는 장수보다 많이 골랐을 때 뺄 이미지를 고르는 화면 — 시안 `IMPORT-09 · 한 번에 가져오기 · 선택한 사진 한도 초과 시`(5422:8891 · 5422:9124).
 * 부모가 그리면 열린다. 고른 직후 준비하기 전에 연다 — 같은 이미지나 담을 수 없는 이미지는 준비해야 알 수 있어 고른 장수 그대로 센다.
 * 눌러도 목록에서 사라지지 않고 표시만 바뀐다. 제목의 개수는 처음 고른 개수 그대로이고, 버튼과 그 위 문구만 누를 때마다 바뀐다.
 * 제외 표시가 하나라도 있을 때 뒤로 가면 나갈지 묻는다(시안 5491:18408).
 */
import { useId, useState } from 'react';

import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import { Dialog } from '@/components/dialog/Dialog';
import { CoverScreen } from '@/features/import/components/CoverScreen';
import { ImageExclusionItem } from '@/features/import/components/ImageExclusionItem';
import type { PickedImage } from '@/features/import/useOverLimitImages';

const NONE: ReadonlySet<number> = new Set();

interface ImageExclusionScreenProps {
  /** 고른 이미지 — 고른 순서대로 */
  images: readonly PickedImage[];
  /** 담을 수 있는 장수 */
  limit: number;
  /** 브라우저가 미리보기를 그리지 못했을 때 */
  onPreviewError: (index: number) => void;
  /** 남긴 이미지를 담을 때 */
  onSave: (images: PickedImage[]) => void;
  /** 담지 않고 나갈 때 */
  onClose: () => void;
}

export function ImageExclusionScreen({
  images,
  limit,
  onPreviewError,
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

  const handleToggle = (index: number) => {
    const next = new Set(excluded);
    if (!next.delete(index)) next.add(index);
    setExcluded(next);
  };

  const handleSave = () => {
    setExcluded(NONE);
    onSave(images.filter((_, index) => !excluded.has(index)));
  };

  return (
    <>
      <CoverScreen open aria-labelledby={titleId} onBack={handleBack}>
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
            {images.map(({ preview }, index) => (
              <ImageExclusionItem
                // 고른 순서는 바뀌지 않는다
                key={index}
                preview={preview}
                onPreviewError={() => onPreviewError(index)}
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
      </CoverScreen>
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
