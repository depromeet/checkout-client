'use client';

/**
 * 한 번에 담기 결과 — 시안 `IMPORT-09 · 한 번에 가져오기 · 완료`(5221:13658), 하나도 담지 못함은 링크 시안(5425:15112)과 같다(디자인 답변).
 * "이번 주 남은 개수"는 받지 못했거나 서버가 종류별 한도를 주지 않으면 줄을 그리지 않는다 — 결과는 볼 수 있는 보조 조회다(C-17).
 */
import type { ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Cta } from '@/components/cta/Cta';
import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import { BATCH_TYPE_NAME, weeklyLimitOf } from '@/features/import/utils';
import { itemQueries } from '@/lib/query/item-queries';
import { remainingCount } from '@/lib/query/utils';

interface ImportBatchResultProps {
  type: ImportBatch['type'];
  title: string;
  /** 제목 아래 안내 */
  description?: string;
  /** 담지 못한 개수 — 0 이면 알리지 않는다 */
  lostCount: number;
  /** 화면 아래 버튼 — 하나 또는 둘 */
  children: ReactNode;
}

export function ImportBatchResult({
  type,
  title,
  description,
  lostCount,
  children,
}: ImportBatchResultProps) {
  const { data: limits } = useQuery(itemQueries.limits());
  const limit = limits === undefined ? null : weeklyLimitOf(limits, type);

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
        {(limit !== null || lostCount > 0) && (
          <dl className="flex flex-col gap-10 divide-y divide-gray-100 rounded-16 bg-gray-0 p-16">
            {limit !== null && (
              <div className="flex items-center justify-between not-last:pb-10">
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
