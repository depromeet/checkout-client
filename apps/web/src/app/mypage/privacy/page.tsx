import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { ConsentSettings } from '@/features/consent/components/ConsentSettings';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 개인정보 및 데이터 관리(COMMON-03 · COMMON-04) — 시안 `COMMON-03 / 개인정보 및 데이터 관리`, 회색 바탕 `gray/0`(시안 2869:40944 · 2869:41217)
// 뒤로가기 머리는 경계 밖 — 동의 상태를 못 받아도 돌아갈 수 있다(C-63). 불러오는 동안은 비워 둔다(시안에 로딩 모양이 없다)
export default function MypagePrivacyPage() {
  return (
    <div className="min-h-dvh bg-gray-0">
      {/* 앞 기록이 없으면 마이페이지로 — 들어오는 링크는 마이페이지 메뉴(`MypageMenu`)에만 있다 */}
      <BackPageHeader backHref={ROUTES.mypage}>
        개인정보 및 데이터 관리
      </BackPageHeader>
      <QueryBoundary fallback={<div aria-busy="true" className="px-20 py-8" />}>
        <ConsentSettings />
      </QueryBoundary>
    </div>
  );
}
