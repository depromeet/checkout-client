import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { AccountInfoCard } from '@/features/mypage/components/AccountInfoCard';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

// 계정 정보(COMMON-04 · 논의) — 시안 `COMMON-04 / 계정 정보`, 회색 바탕(시안 #f8f8f8 변수 없음 → gray-0) · 위아래 8
// 뒤로가기 머리는 경계 밖 — 내 정보를 못 받아도 돌아갈 수 있다(C-63). 불러오는 동안은 비워 둔다(시안에 로딩 모양이 없다)
export default function MypageAccountPage() {
  return (
    <div className="min-h-dvh bg-gray-0">
      <BackPageHeader>계정 정보</BackPageHeader>
      <div className="py-8">
        <QueryBoundary fallback={<div aria-busy="true" />}>
          <AccountInfoCard />
        </QueryBoundary>
      </div>
    </div>
  );
}
