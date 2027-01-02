'use client';

/**
 * 한 번에 담기 결과 — 시안 `IMPORT-09 · 한 번에 가져오기 · 완료`(5221:13658) · 확인이 필요한 이미지 있음(7123:13515), 하나도 담지 못함은 링크 시안(5425:15112)과 같다(디자인 답변).
 * "이번 주 남은 개수"는 받지 못했거나 서버가 종류별 한도를 주지 않으면 줄을 그리지 않는다 — 결과는 볼 수 있는 보조 조회다(C-17).
 */
import Link from 'next/link';
import type { ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Cta } from '@/components/cta/Cta';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import { BATCH_TYPE_NAME, weeklyLimitOf } from '@/features/import/utils';
import { cn } from '@/lib/cn';
import { itemQueries } from '@/lib/query/item-queries';
import { remainingCount } from '@/lib/query/utils';
import { ROUTES } from '@/lib/routes';

interface ImportBatchResultProps {
  type: ImportBatch['type'];
  title: string;
  /** 제목 아래 안내 */
  description?: string;
  /** 담은 개수 */
  savedCount: number;
  /** 담지 못한 개수 — 0 이면 알리지 않는다 */
  lostCount: number;
  /** 이번에 담은 것 중 확인이 필요한 개수 — 0 이면 담은 개수와 함께 알리지 않는다(시안) */
  attentionCount: number;
  /** 화면 아래 버튼 — 하나 또는 둘 */
  children: ReactNode;
}

export function ImportBatchResult({
  type,
  title,
  description,
  savedCount,
  lostCount,
  attentionCount,
  children,
}: ImportBatchResultProps) {
  const { data: limits } = useQuery(itemQueries.limits());
  const limit = limits === undefined ? null : weeklyLimitOf(limits, type);

  const hasAttention = attentionCount > 0;

  return (
    <>
      <div className="flex flex-1 flex-col gap-20 p-20">
        <div className="flex flex-1 flex-col items-center justify-center gap-40">
          {/* ⚠️ 임시: 시안의 그림 자리가 비어 있어 회색 원으로 둔다 — 그림을 받으면 바꾼다. C-56 예외: 120 은 크기 토큰에 없다(시안 값) */}
          <div
            aria-hidden="true"
            className="size-[120px] rounded-full bg-gray-50"
          />
          <div role="status" className="flex flex-col gap-12 text-center">
            <h2 className="typo-heading-1-bold text-gray-850">{title}</h2>
            {description !== undefined && (
              <p className="typo-body-1-normal-medium text-gray-400">
                {description}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-10 empty:hidden">
          {(limit !== null || lostCount > 0 || hasAttention) && (
            <dl
              className={cn(
                'flex flex-col gap-10 rounded-16 bg-gray-0 p-16',
                // 줄 사이 선은 담지 못함 시안에만 있다
                lostCount > 0 && 'divide-y divide-gray-100',
              )}
            >
              {hasAttention && (
                <div className="flex items-center justify-between">
                  <dt className="typo-body-2-normal-medium text-gray-400">
                    담은 {BATCH_TYPE_NAME[type]}
                  </dt>
                  <dd className="typo-body-1-normal-bold text-gray-700">
                    {savedCount}개
                  </dd>
                </div>
              )}
              {limit !== null && (
                <div
                  className={cn(
                    'flex items-center justify-between',
                    lostCount > 0 && 'pb-10',
                  )}
                >
                  <dt className="typo-body-2-normal-medium text-gray-400">
                    이번 주 남은 개수
                  </dt>
                  <dd className="typo-body-1-normal-bold text-gray-700">
                    {remainingCount(limit)}
                    <span className="typo-body-1-normal-medium text-gray-300">
                      {` / ${limit.limit}`}
                    </span>
                  </dd>
                </div>
              )}
              {lostCount > 0 && (
                <div className="flex items-center justify-between">
                  <dt className="typo-body-2-normal-medium text-gray-400">
                    담지 못한 {BATCH_TYPE_NAME[type]}
                  </dt>
                  <dd className="typo-body-1-normal-bold text-gray-700">
                    {lostCount}개
                  </dd>
                </div>
              )}
            </dl>
          )}
          {hasAttention && (
            <Link
              href={ROUTES.collectionAttention}
              className="flex items-center justify-between gap-4 rounded-12 bg-secondary-50 px-16 py-14 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
            >
              <span className="typo-body-2-normal-medium text-gray-600">
                확인이 필요한 {BATCH_TYPE_NAME[type]}
              </span>{' '}
              <span className="flex items-center gap-2 typo-body-1-normal-bold text-secondary-500">
                {attentionCount}개
                <CaretRightIcon className="size-dimension-18" />
              </span>
            </Link>
          )}
        </div>
      </div>
      <Cta
        variant="double"
        safeArea
        data-bottom-bar
        className="sticky bottom-0"
      >
        {children}
      </Cta>
    </>
  );
}
