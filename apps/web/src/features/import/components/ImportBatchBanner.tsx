'use client';

/**
 * 컬렉션 첫 화면의 진행 상황 배너 — 시안 `IMPORT-09 · 진행 상황 배너` 준비 중(7123:13879) · 뺄 것 고르기(7172:29619) · 담는 중(5491:18406) · 완료(5491:18407) · 모두 중복(7123:13671) · 실패(7123:13661), PRD IMPORT-08 · 09.
 * 담는 중에는 어디를 눌러도, 담을 수 있는 장수를 넘으면 [선택하기], 끝나면 [결과 보기]로 그 화면에 간다 — 결과를 보면 배너는 없어진다(I-9 · 이 기기만 아는 결과는 `useClearBatchSavingOnLeave`). 보여 줄 담기가 없으면 그리지 않는다.
 * 진행을 받기 전이거나 받지 못했을 때도 그리지 않는다 — 화면을 막지 않는 보조 조회다(C-17).
 * 링크도 이미지도 모두 담거나 하나도 담지 않아(I-7) 시안의 "N개 완료 · N개 실패"는 나올 수 없다.
 * 놓는 자리는 부르는 쪽이 정한다.
 */
import Link from 'next/link';

import { useQuery } from '@tanstack/react-query';

import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import type { BannerStatus } from '@/features/import/components/ImportBatchBannerArt';
import { ImportBatchBannerContent } from '@/features/import/components/ImportBatchBannerContent';
import {
  importQueries,
  useBatchSaving,
} from '@/features/import/import-queries';
import {
  BATCH_TYPE_NAME,
  batchPercent,
  percentLabel,
  preparingLabel,
} from '@/features/import/utils';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/lib/routes';

// 시안의 그림자는 번짐 60 — Figma 가 코드로 준 값(30)이 아니라 같은 이름의 토큰을 쓴다
const BANNER_CLASS =
  'flex w-full items-center gap-16 rounded-full bg-white py-14 pr-24 pl-16 shadow-spread-small';

// 이동이라 `Button` 대신 링크로 그린다(C-42) — 모양은 `Button` Primary · Small 과 같다
const ACTION_LINK_CLASS =
  'inline-flex h-dimension-32 shrink-0 items-center justify-center rounded-8 bg-primary-500 px-12 typo-label-1-normal-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 active:bg-primary-600';

export function ImportBatchBanner() {
  const saving = useBatchSaving();
  const { data } = useQuery(importQueries.currentBatch());
  // 받기 전이거나 받지 못했으면 동의한 것으로 보고 움직인다 — 그림만 바뀌는 보조 조회다(C-17)
  const { data: me } = useQuery(memberQueries.me());
  const isConsentWithdrawn = me !== undefined && isAiConsentWithdrawn(me);

  const renderProgress = (
    status: Extract<BannerStatus, 'saving' | 'paused'>,
    type: ImportBatch['type'],
    description: string,
  ) => (
    <Link
      // 배너가 있으면 화면 아래에 여백을 더한다(`CollectionAddFab`)
      data-import-banner
      href={ROUTES.collectionSaving}
      className={cn(
        BANNER_CLASS,
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900',
      )}
    >
      <ImportBatchBannerContent
        status={status}
        type={type}
        title={`${BATCH_TYPE_NAME[type]} 담는 중`}
        description={description}
      />
    </Link>
  );
  const renderAction = (
    status: BannerStatus,
    type: ImportBatch['type'],
    title: string,
    description: string,
    actionLabel: string,
  ) => (
    <div data-import-banner className={BANNER_CLASS}>
      <ImportBatchBannerContent
        status={status}
        type={type}
        title={title}
        description={description}
      />
      <Link
        href={ROUTES.collectionSaving}
        className={cn(
          ACTION_LINK_CLASS,
          // 끝날 때 폴더가 닫히는 것과 함께 나타난다
          (status === 'done' || status === 'failed') &&
            'animate-banner-result motion-reduce:animate-none',
        )}
      >
        {actionLabel}
      </Link>
    </div>
  );
  const renderResult = (
    status: Extract<BannerStatus, 'done' | 'failed'>,
    type: ImportBatch['type'],
    title: string,
    description: string,
  ) => renderAction(status, type, title, description, '결과 보기');

  // 담기 전까지와 담지 못한 것은 이 기기만 안다. 담은 뒤에는 서버의 진행을 보인다
  if (saving !== null)
    switch (saving.kind) {
      case 'preparing':
        return renderProgress(
          'saving',
          'IMAGE',
          preparingLabel(saving.preparedCount, saving.totalCount),
        );
      // 다른 화면에 있는 동안 넘은 것을 알게 됐다 — 뺄 것을 골라야 담기 시작한다
      case 'overLimit':
        return renderAction(
          'paused',
          'IMAGE',
          '이미지 담기 대기 중',
          `${saving.previews.length - saving.limit}개 이상 제외해 주세요`,
          '선택하기',
        );
      case 'uploading':
        return renderProgress('saving', saving.type, percentLabel(0));
      case 'failed':
        return renderResult(
          'failed',
          saving.type,
          `${BATCH_TYPE_NAME[saving.type]} 담기 실패`,
          `${BATCH_TYPE_NAME[saving.type]}를 담지 못했어요`,
        );
      case 'allRejected':
        return renderResult(
          'failed',
          'IMAGE',
          '이미지 담기 실패',
          '이미지를 담지 못했어요',
        );
      case 'allDuplicate':
        return renderResult(
          'done',
          saving.type,
          `${BATCH_TYPE_NAME[saving.type]} 담기 완료`,
          `모두 담아둔 ${BATCH_TYPE_NAME[saving.type]}예요`,
        );
      case 'started':
        break;
    }
  if (data === undefined || data.batch === null) return null;
  const { batch } = data;
  return batch.status === 'PROCESSING'
    ? renderProgress(
        isConsentWithdrawn ? 'paused' : 'saving',
        batch.type,
        percentLabel(batchPercent(batch)),
      )
    : renderResult(
        'done',
        batch.type,
        `${BATCH_TYPE_NAME[batch.type]} 담기 완료`,
        `${batch.totalCount}개 완료`,
      );
}
