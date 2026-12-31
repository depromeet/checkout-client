'use client';

import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import {
  collectionQueries,
  useRetryInsight,
} from '@/features/collection/collection-queries';
import { InsightHeadline } from '@/features/collection/components/InsightHeadline';
import { InsightLoadError } from '@/features/collection/components/InsightLoadError';
import { InsightSkeleton } from '@/features/collection/components/InsightSkeleton';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

interface DashboardInsightProps {
  totalCount: number;
}

/**
 * 인사이트 한 줄의 조회 (S-15). 늦거나 실패해도 현황 · 진열대는 그대로 쓴다.
 * ⚠️ C-17 예외: 받지 못해도 화면을 쓸 수 있는 보조 조회라 `useQuery` 로 받는다. 경계에 맡기면 실패한 동안 이 조회를 보는 곳이 없어,
 * 대시보드에 다시 들어오거나 정리가 끝나도 다시 받지 않고 실패 화면이 남는다.
 * 받기 전과 [다시 불러오기]로 받는 동안은 불러오는 틀, 실패하면 실패 화면이다 (시안 노트 6876:28066).
 * 눌러서 다시 받은 것이 또 실패했을 때만 토스트로 알린다
 */
export function DashboardInsight({ totalCount }: DashboardInsightProps) {
  const { data: insight, isError } = useQuery(collectionQueries.insight());
  const retryInsight = useRetryInsight();
  // 또 실패할 때마다 토스트를 처음부터 다시 띄우도록 차례를 쥔다. 0 이면 띄우지 않는다
  const [toastTurn, setToastTurn] = useState(0);
  // 다른 화면에 갔다 돌아오면 떠 있던 토스트는 닫혀 있다(#170)
  useCloseOnHide(() => setToastTurn(0));

  const handleRetry = () =>
    retryInsight.mutate(undefined, {
      onError: () => setToastTurn((turn) => turn + 1),
    });

  return (
    <>
      {insight !== undefined ? (
        <InsightHeadline insight={insight} totalCount={totalCount} />
      ) : isError ? (
        <InsightLoadError onRetry={handleRetry} />
      ) : (
        <InsightSkeleton />
      )}
      {toastTurn > 0 && (
        <FloatingToast key={toastTurn} onDone={() => setToastTurn(0)}>
          <Toast status="negative">잠시 후 다시 시도해 주세요.</Toast>
        </FloatingToast>
      )}
    </>
  );
}
