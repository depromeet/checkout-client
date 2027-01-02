'use client';

import Link from 'next/link';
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
import {
  BATCH_TYPE_NAME,
  batchPercent,
  percentLabel,
} from '@/features/import/utils';
import { ROUTES } from '@/lib/routes';

// 이동이라 `Button` 대신 링크로 그린다(C-42) — 모양은 `Button` Primary · Large 와 같다
// ⚠️ C-56 예외: 그라데이션 값은 토큰이 없다(`Button` 과 같은 값)
const VIEW_LINK_CLASS =
  'inline-flex h-dimension-56 items-center justify-center rounded-16 bg-primary-500 bg-[radial-gradient(60%_160%_at_0%_100%,rgb(255_138_102/0.8)_0%,rgb(255_106_69/0.8)_35%,rgb(255_69_36/0)_90%)] px-20 typo-body-1-normal-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 active:bg-primary-600';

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

  const isSavedHere =
    batch !== null &&
    saving !== null &&
    saving.kind === 'started' &&
    saving.batchId === batch.batchId;

  return (
    <>
      {batch === null && <div aria-busy="true" className="flex-1" />}
      {batch !== null && batch.status === 'PROCESSING' && (
        <>
          <ImportBatchHeader onBack={onLeave} />
          <SavingProgress
            type={batch.type}
            count={batch.totalCount}
            duplicateCount={isSavedHere ? saving.duplicateCount : 0}
            percent={batchPercent(batch)}
            progressLabel={percentLabel(batchPercent(batch))}
            onLeave={onLeave}
          />
        </>
      )}
      {batch !== null && batch.status === 'DONE' && (
        <ImportBatchResult
          type={batch.type}
          title={`${BATCH_TYPE_NAME[batch.type]} ${batch.totalCount}개를 담았어요`}
          savedCount={batch.totalCount}
          lostCount={0}
          attentionCount={batch.attentionCount}
        >
          <Button variant="secondary" onClick={onLeave}>
            닫기
          </Button>
          {/* 목록은 링크 탭이 먼저 열려, 담은 종류의 탭을 주소로 고른다. 뒤로 가면 이미 확인한 결과로 돌아오지 않게 바꿔 끼운다 */}
          <Link
            href={`${ROUTES.collectionAll}?type=${batch.type}`}
            replace
            className={VIEW_LINK_CLASS}
          >
            담은 {BATCH_TYPE_NAME[batch.type]} 보기
          </Link>
        </ImportBatchResult>
      )}
    </>
  );
}
