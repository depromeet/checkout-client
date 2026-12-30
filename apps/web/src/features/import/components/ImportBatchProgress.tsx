'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { Button } from '@/components/button/Button';
import { ImportBatchHeader } from '@/features/import/components/ImportBatchHeader';
import { ImportBatchResult } from '@/features/import/components/ImportBatchResult';
import { SavingProgress } from '@/features/import/components/SavingProgress';
import {
  type ImagesSaving,
  importQueries,
  useConfirmBatch,
} from '@/features/import/import-queries';
import { BATCH_TYPE_NAME, batchPercent } from '@/features/import/utils';
import { ROUTES } from '@/lib/routes';

interface ImportBatchProgressProps {
  /** 이 기기에서 담은 것 — 뺀 중복 수는 담을 때만 알 수 있다 */
  saving: ImagesSaving | null;
  onLeave: () => void;
}

/**
 * 서버가 정리 중인 진행 상황(I-8)과 다 끝난 뒤의 결과. 보여 줄 것이 없으면(담은 적이 없거나 결과를 확인함) 컬렉션으로 보낸다.
 * 이미지는 모두 담거나 하나도 담지 않아(I-7) 시안의 일부 완료(5297:14103)는 나올 수 없다
 */
export function ImportBatchProgress({
  saving,
  onLeave,
}: ImportBatchProgressProps) {
  const router = useRouter();
  const {
    data: { batch: current },
  } = useSuspenseQuery(importQueries.currentBatch());
  const { mutate: confirm, variables: confirmed } = useConfirmBatch();
  // 확인하면 서버가 더 주지 않는다 — 떠날 때까지 보던 결과를 이어 그린다
  const batch = current ?? confirmed ?? null;
  const isEmpty = batch === null;
  const finished =
    current !== null && current.status === 'DONE' ? current : null;

  // ⚠️ C-18 예외: 조회 결과로 화면을 떠나는 것이라 옮길 핸들러가 없다. 바꿔 끼우기라 두 번 돌아도 결과가 같다
  useEffect(() => {
    if (isEmpty) router.replace(ROUTES.collection);
  }, [isEmpty, router]);

  // ⚠️ C-18 예외: 결과가 보이면 확인한 것이라(I-9) 옮길 핸들러가 없다 — 보고 있는 동안 끝나면 누르는 것도 없다.
  // 이미 확인했어도 204 라 두 번 보내도 결과가 같다
  useEffect(() => {
    if (finished !== null) confirm(finished);
  }, [finished, confirm]);

  if (batch === null) return <div aria-busy="true" className="flex-1" />;
  const typeName = BATCH_TYPE_NAME[batch.type];
  if (batch.status === 'DONE')
    return (
      <ImportBatchResult
        type={batch.type}
        title={`${typeName} ${batch.totalCount}개를 담았어요`}
        lostCount={0}
      >
        <Button variant="secondary" onClick={onLeave}>
          닫기
        </Button>
        {/* 뒤로 가면 이미 확인한 결과로 돌아오지 않게 바꿔 끼운다 */}
        <Button onClick={() => router.replace(ROUTES.collectionAll)}>
          담은 {typeName} 보기
        </Button>
      </ImportBatchResult>
    );
  const isSavedHere =
    saving !== null &&
    saving.kind === 'started' &&
    saving.batchId === batch.batchId;
  return (
    <>
      <ImportBatchHeader onBack={onLeave} />
      <SavingProgress
        type={batch.type}
        count={batch.totalCount}
        duplicateCount={isSavedHere ? saving.duplicateCount : 0}
        percent={batchPercent(batch)}
        onLeave={onLeave}
      />
    </>
  );
}
