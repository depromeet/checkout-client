'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { SavingProgress } from '@/features/import/components/SavingProgress';
import {
  type ImagesSaving,
  importQueries,
} from '@/features/import/import-queries';
import { batchPercent } from '@/features/import/utils';
import { ROUTES } from '@/lib/routes';

interface ImportBatchProgressProps {
  /** 이 기기에서 담은 것 — 뺀 중복 수는 담을 때만 알 수 있다 */
  saving: ImagesSaving | null;
  onLeave: () => void;
}

/** 서버가 정리 중인 진행 상황(I-8). 보여 줄 것이 없으면(담은 적이 없거나 결과를 확인함) 컬렉션으로 보낸다 */
export function ImportBatchProgress({
  saving,
  onLeave,
}: ImportBatchProgressProps) {
  const router = useRouter();
  const {
    data: { batch },
  } = useSuspenseQuery(importQueries.currentBatch());
  const isEmpty = batch === null;

  // ⚠️ C-18 예외: 조회 결과로 화면을 떠나는 것이라 옮길 핸들러가 없다. 바꿔 끼우기라 두 번 돌아도 결과가 같다
  useEffect(() => {
    if (isEmpty) router.replace(ROUTES.collection);
  }, [isEmpty, router]);

  if (batch === null) return <div aria-busy="true" className="flex-1" />;
  const isSavedHere =
    saving !== null &&
    saving.kind === 'started' &&
    saving.batchId === batch.batchId;
  return (
    <SavingProgress
      type={batch.type}
      count={batch.totalCount}
      duplicateCount={isSavedHere ? saving.duplicateCount : 0}
      percent={batchPercent(batch)}
      onLeave={onLeave}
    />
  );
}
