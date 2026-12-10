import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { AccountInfoCard } from '@/features/mypage/components/AccountInfoCard';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 계정 정보(COMMON-04) — 시안 `2878:9046` · `2878:8963`. 회색 바탕 `gray/0` · 머리 `App Bar / Type=Center` · 내용 위아래 8 · 좌우 20
// 뒤로가기 머리는 경계 밖 — 내 정보를 못 받아도 돌아갈 수 있다(C-63). 불러오는 동안은 비워 둔다(시안에 로딩 모양이 없다)
export default function MypageAccountPage() {
  return (
    <div className="min-h-dvh bg-gray-0">
      {/* 앞 기록이 없으면 마이페이지로 — 들어오는 링크는 마이페이지 메뉴(`MypageMenu`)에만 있다 */}
      <BackPageHeader backHref={ROUTES.mypage}>계정 정보</BackPageHeader>
      <div className="px-20 py-8">
        <QueryBoundary fallback={<div aria-busy="true" />}>
          <AccountInfoCard />
        </QueryBoundary>
      </div>
    </div>
  );
}
