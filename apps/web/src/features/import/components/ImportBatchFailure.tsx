'use client';

import { Button } from '@/components/button/Button';
import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import { ImportBatchResult } from '@/features/import/components/ImportBatchResult';
import { useClearBatchSavingOnLeave } from '@/features/import/import-queries';
import { BATCH_TYPE_NAME } from '@/features/import/utils';

interface ImportBatchFailureProps {
  type: ImportBatch['type'];
  /** 담지 못한 개수 */
  count: number;
  /** 잠시 뒤 다시 하면 될 수 있는지 — 모두 담을 수 없는 이미지였으면 다시 해도 같다 */
  canRetry: boolean;
  onClose: () => void;
}

/** 하나도 담지 못했을 때의 결과. 준비하거나 올리다 멈췄거나 담기(I-7)가 실패한 것은 이 기기만 안다 */
export function ImportBatchFailure({
  type,
  count,
  canRetry,
  onClose,
}: ImportBatchFailureProps) {
  useClearBatchSavingOnLeave();

  return (
    <ImportBatchResult
      type={type}
      title={`${BATCH_TYPE_NAME[type]}를 담지 못했어요`}
      description={canRetry ? '잠시 후 다시 시도해 주세요.' : undefined}
      lostCount={count}
    >
      <Button onClick={onClose}>닫기</Button>
    </ImportBatchResult>
  );
}
