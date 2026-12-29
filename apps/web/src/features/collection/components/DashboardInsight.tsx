'use client';

import { useSuspenseQuery } from '@tanstack/react-query';

import { collectionQueries } from '@/features/collection/collection-queries';
import { InsightHeadline } from '@/features/collection/components/InsightHeadline';

interface DashboardInsightProps {
  totalCount: number;
}

/** 인사이트 한 줄의 조회 (S-15) — 늦거나 실패해도 현황 · 진열대는 그대로 쓰게 대시보드가 경계를 따로 두른다 */
export function DashboardInsight({ totalCount }: DashboardInsightProps) {
  const { data: insight } = useSuspenseQuery(collectionQueries.insight());

  return <InsightHeadline insight={insight} totalCount={totalCount} />;
}
