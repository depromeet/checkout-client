import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';

/** 정리 상태 목록을 받는 중 — 처음 받을 때(경계의 자리)와 다음 쪽을 받을 때(목록 아래) */
export function ImportListLoading() {
  return (
    <div role="status" className="flex justify-center py-16">
      <LoadingIndicator />
      <span className="sr-only">불러오는 중</span>
    </div>
  );
}
