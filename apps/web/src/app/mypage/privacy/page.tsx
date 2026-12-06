import { ConsentSettings } from '@/features/consent/components/ConsentSettings';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

// 개인정보 및 데이터 관리(COMMON-03 · COMMON-04) — 시안 `COMMON-03 / 개인정보 및 데이터 관리`, 회색 바탕(시안 #f8f8f8 변수 없음 → gray-0)
export default function MypagePrivacyPage() {
  return (
    <div className="min-h-dvh bg-gray-0">
      <BackPageHeader>개인정보 및 데이터 관리</BackPageHeader>
      <ConsentSettings />
    </div>
  );
}
