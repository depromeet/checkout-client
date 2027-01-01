// 컬렉션 탭 메인 — 대시보드 (INSIGHT-01 · 03 · 07).
// 하위 화면(저장물 목록 · 저장물 상세)의 경로는 `@/lib/routes` 에 있다.
import { CollectionAddFab } from '@/features/collection/components/CollectionAddFab';
import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionDashboard } from '@/features/collection/components/CollectionDashboard';
import { CollectionHeader } from '@/features/collection/components/CollectionHeader';
import { CollectionQueryBoundary } from '@/features/collection/components/CollectionQueryBoundary';
import { DashboardSkeleton } from '@/features/collection/components/DashboardSkeleton';
import { ImportBatchBanner } from '@/features/import/components/ImportBatchBanner';
import { isProductionDeploy } from '@/lib/env';

export default function CollectionPage() {
  return (
    // 아직 쓸 수 없는 담기는 운영에서만 숨긴다 — 로컬 · dev · 미리보기에서는 이어서 만들며 확인한다(#409).
    // 앱에서 가져오기는 고른 링크를 담는 일이 남았고(#516), 이미지로 담기는 운영 서버가 API 를 켜기 전이다. 따로 연다
    <CollectionAddMenu
      hideApp={isProductionDeploy()}
      hideImage={isProductionDeploy()}
    >
      <CollectionHeader />
      <CollectionQueryBoundary
        errorLayout="centered"
        fallback={<DashboardSkeleton />}
      >
        <CollectionDashboard />
      </CollectionQueryBoundary>
      {/* 현황을 받는 중이거나 받지 못해도 담을 수 있게 경계 밖에 둔다 */}
      <CollectionAddFab banner={<ImportBatchBanner />} />
    </CollectionAddMenu>
  );
}
