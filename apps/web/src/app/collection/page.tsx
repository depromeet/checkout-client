// 컬렉션 탭 메인 — 현황 카드와 최근 담아둔 정보 (INSIGHT-01 · 03 · 04).
// 하위 화면(저장물 목록 · 저장물 상세)의 경로는 `@/lib/routes` 에 있다.
import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionDashboardContent } from '@/features/collection/components/CollectionDashboardContent';
import { CollectionHeader } from '@/features/collection/components/CollectionHeader';
import { CollectionQueryBoundary } from '@/features/collection/components/CollectionQueryBoundary';

export default function CollectionPage() {
  return (
    <>
      <CollectionHeader />
      <CollectionQueryBoundary
        errorLayout="centered"
        fallback={<LoadingStatus />}
      >
        <CollectionDashboardContent />
      </CollectionQueryBoundary>
      {/* 현황을 받는 중이거나 받지 못해도 담을 수 있게 경계 밖에 둔다 */}
      <CollectionAddMenu />
    </>
  );
}
