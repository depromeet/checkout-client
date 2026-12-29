// 컬렉션 탭 메인 — 현황 카드와 최근 담아둔 정보 (INSIGHT-01 · 03 · 04).
// 하위 화면(저장물 목록 · 저장물 상세)의 경로는 `@/lib/routes` 에 있다.
// ⚠️ 임시(#448): 12월 29일 운영 배포 동안 담기 메뉴(`CollectionAddMenu`)를 두지 않고 가져오기 탭에서 담는다. 배포 뒤 되돌린다.
import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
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
    </>
  );
}
