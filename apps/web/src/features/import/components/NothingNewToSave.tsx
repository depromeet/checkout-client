'use client';

import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import { useClearBatchSavingOnLeave } from '@/features/import/import-queries';
import { BATCH_TYPE_NAME } from '@/features/import/utils';

interface NothingNewToSaveProps {
  type: ImportBatch['type'];
  onClose: () => void;
  /** [다른 이미지 고르기]는 사진첩을, [다른 파일 고르기]는 가져올 곳을 다시 연다 */
  onPickAgain: () => void;
}

/** 고른 것을 모두 이미 담았을 때 — 시안 `IMPORT-09 · 한 번에 가져오기 · 새로 담을 이미지 없음`(5297:14059), 링크는 PRD IMPORT-08 문구 */
export function NothingNewToSave({
  type,
  onClose,
  onPickAgain,
}: NothingNewToSaveProps) {
  useClearBatchSavingOnLeave();

  return (
    <>
      <div role="status" className="flex flex-1 flex-col gap-12 px-20 py-24">
        <h2 className="typo-heading-1-bold text-gray-850">
          새로 담을 {BATCH_TYPE_NAME[type]}가 없어요
        </h2>
        <p className="typo-body-1-normal-medium text-gray-400">
          모두 이미 담아두었어요.
        </p>
      </div>
      <Cta
        variant="vertical"
        safeArea
        data-bottom-bar
        className="sticky bottom-0"
      >
        <Button onClick={onClose}>컬렉션에서 확인하기</Button>
        <Button variant="text" onClick={onPickAgain}>
          {type === 'IMAGE' ? '다른 이미지 고르기' : '다른 파일 고르기'}
        </Button>
      </Cta>
    </>
  );
}
