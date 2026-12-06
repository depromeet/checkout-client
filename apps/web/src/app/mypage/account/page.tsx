import { AccountInfoCard } from '@/features/mypage/components/AccountInfoCard';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

// 계정 정보(COMMON-04 · 논의) — 시안 `COMMON-04 / 계정 정보`, 회색 바탕(시안 #f8f8f8 변수 없음 → gray-0) · 위아래 8
export default function MypageAccountPage() {
  return (
    <div className="min-h-dvh bg-gray-0">
      <BackPageHeader>계정 정보</BackPageHeader>
      <div className="py-8">
        <AccountInfoCard />
      </div>
    </div>
  );
}
