'use client';

/**
 * 컬렉션 첫 화면의 진행 상황 배너 — 시안 `IMPORT-09 · 진행 상황 배너` 준비 중(7123:13879) · 담는 중(5491:18406) · 완료(5491:18407) · 실패(7123:13661), PRD IMPORT-08 · 09.
 * 담는 중에는 어디를 눌러도, 끝나면 [결과 보기]로 그 화면에 가 결과를 본다 — 결과를 보면 배너는 없어진다(I-9 · 이 기기만 아는 결과는 `useClearImagesSavingOnLeave`). 보여 줄 담기가 없으면 그리지 않는다.
 * 진행을 받기 전이거나 받지 못했을 때도 그리지 않는다 — 화면을 막지 않는 보조 조회다(C-17).
 * 이미지는 모두 담거나 하나도 담지 않아(I-7) 시안의 "N개 완료 · N개 실패"는 나올 수 없다.
 * 놓는 자리는 부르는 쪽이 정한다.
 */
import Link from 'next/link';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ImportBatchBannerContent } from '@/features/import/components/ImportBatchBannerContent';
import {
  clearImagesSaving,
  importQueries,
  useImagesSaving,
} from '@/features/import/import-queries';
import {
  BATCH_TYPE_NAME,
  batchPercent,
  percentLabel,
  preparingLabel,
} from '@/features/import/utils';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/lib/routes';

// 시안의 그림자는 번짐 60 — Figma 가 코드로 준 값(30)이 아니라 같은 이름의 토큰을 쓴다
const BANNER_CLASS =
  'flex w-full items-center gap-16 rounded-full bg-white py-14 pr-24 pl-16 shadow-spread-small';

// 이동이라 `Button` 대신 링크로 그린다(C-42) — 모양은 `Button` Primary · Small 과 같다
const RESULT_LINK_CLASS =
  'inline-flex h-dimension-32 shrink-0 items-center justify-center rounded-8 bg-primary-500 px-12 typo-label-1-normal-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 active:bg-primary-600';

export function ImportBatchBanner() {
  const queryClient = useQueryClient();
  const saving = useImagesSaving();
  const { data } = useQuery(importQueries.currentBatch());

  // 앞서 고른 것이 모두 중복이었으면 그 안내가 남아, 배너가 알린 담기(다른 기기에서 담은 것) 대신 보인다.
  // 담은 결과는 지우지 않는다 — 뺀 중복 수를 그 화면이 쓴다
  const handleOpen = () => {
    if (saving !== null && saving.kind === 'allDuplicate')
      clearImagesSaving(queryClient);
  };

  const renderProgress = (typeName: string, description: string) => (
    <Link
      // 배너가 있으면 화면 아래에 여백을 더한다(`CollectionAddFab`)
      data-import-banner
      href={ROUTES.collectionSaving}
      onClick={handleOpen}
      className={cn(
        BANNER_CLASS,
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900',
      )}
    >
      <ImportBatchBannerContent
        title={`${typeName} 담는 중`}
        description={description}
      />
    </Link>
  );
  const renderResult = (title: string, description: string) => (
    <div data-import-banner className={BANNER_CLASS}>
      <ImportBatchBannerContent title={title} description={description} />
      <Link
        href={ROUTES.collectionSaving}
        onClick={handleOpen}
        className={RESULT_LINK_CLASS}
      >
        결과 보기
      </Link>
    </div>
  );

  // 담기 전까지와 담지 못한 것은 이 기기만 안다. 담은 뒤에는 서버의 진행을 보인다
  if (saving !== null)
    switch (saving.kind) {
      case 'preparing':
        return renderProgress(
          BATCH_TYPE_NAME.IMAGE,
          preparingLabel(saving.preparedCount, saving.totalCount),
        );
      // ⚠️ 임시: 다른 화면에 있는 동안 한도를 넘은 것을 알게 됐을 때의 배너는 시안이 없다 — 준비를 마친 모습으로 두고, 누르면 뺄 것을 고른다
      case 'overLimit':
        return renderProgress(
          BATCH_TYPE_NAME.IMAGE,
          preparingLabel(saving.totalCount, saving.totalCount),
        );
      case 'uploading':
        return renderProgress(BATCH_TYPE_NAME.IMAGE, percentLabel(0));
      case 'failed':
      case 'allRejected':
        return renderResult('이미지 담기 실패', '이미지를 담지 못했어요');
      case 'allDuplicate':
      case 'started':
        break;
    }
  if (data === undefined || data.batch === null) return null;
  const { batch } = data;
  const typeName = BATCH_TYPE_NAME[batch.type];
  return batch.status === 'PROCESSING'
    ? renderProgress(typeName, percentLabel(batchPercent(batch)))
    : renderResult(`${typeName} 담기 완료`, `${batch.totalCount}개 완료`);
}
