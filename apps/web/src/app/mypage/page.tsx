import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { MypageBackButton } from '@/features/mypage/components/MypageBackButton';
import { MypageMenu } from '@/features/mypage/components/MypageMenu';
import { MypageProfile } from '@/features/mypage/components/MypageProfile';

// 마이페이지(COMMON-04 · 논의) — 시안 `COMMON-04 / 마이페이지`. 회색 바탕(시안 #f8f8f8, 변수 없음 → gray-0), 위 8 · 사이 12.
// 프로필 이름은 프로필이 내 정보(A-5)에서 받는다. 경계는 프로필만 — 프로필이 실패해도 메뉴(로그아웃 등)는 쓸 수 있다(C-63).
// 불러오는 동안은 비워 둔다(시안에 로딩 모양이 없다)
export default function MypagePage() {
  return (
    <div className="flex min-h-dvh flex-col gap-12 bg-gray-0 pt-8">
      <h1 className="sr-only">마이페이지</h1>
      <div className="px-20">
        <MypageBackButton />
      </div>
      <QueryBoundary fallback={<div aria-busy="true" />}>
        <MypageProfile />
      </QueryBoundary>
      <MypageMenu />
    </div>
  );
}
