'use client';

import { Button } from '@/components/button/Button';
import { ImportBatchResult } from '@/features/import/components/ImportBatchResult';
import { useClearImagesSavingOnLeave } from '@/features/import/import-queries';

interface ImportBatchFailureProps {
  /** 담지 못한 장수 */
  count: number;
  onClose: () => void;
}

/** 여러 장을 하나도 담지 못했을 때의 결과. 올리다 멈췄거나 담기(I-7)가 실패한 것은 이 기기만 안다 */
export function ImportBatchFailure({
  count,
  onClose,
}: ImportBatchFailureProps) {
  useClearImagesSavingOnLeave();

  return (
    <ImportBatchResult
      type="IMAGE"
      title="이미지를 담지 못했어요"
      description="잠시 후 다시 시도해 주세요."
      savedCount={0}
      lostCount={count}
      attentionCount={0}
    >
      <Button onClick={onClose}>닫기</Button>
    </ImportBatchResult>
  );
}
