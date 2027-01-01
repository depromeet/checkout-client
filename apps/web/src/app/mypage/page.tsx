import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { MypageMenu } from '@/features/mypage/components/MypageMenu';
import { MypageProfile } from '@/features/mypage/components/MypageProfile';
import { MypageProfileLoading } from '@/features/mypage/components/MypageProfileLoading';
import { SaveLimitCard } from '@/features/mypage/components/SaveLimitCard';

// 마이페이지(COMMON-04) — 시안 `2878:9343`(이름이 "계정 정보"로 붙어 있음). 회색 바탕 `gray/0`,
// 하단 탭의 MY 라 뒤로 가기가 없다 — 머리는 `App Bar / Type=Main`(높이 64 · 제목 `Heading 1/Bold`, 시안 5332:12844), 내용은 위아래 8 · 좌우 20 · 사이 12.
// 회색 바탕을 하단 탭의 번지는 자리(26)까지 내려, 탭 위쪽이 흰색이 아니라 회색에서 번지게 한다.
// 프로필 이름은 프로필이 내 정보(A-5)에서 받는다. 경계는 프로필만 — 프로필이 실패해도 메뉴(로그아웃 등)는 쓸 수 있다(C-17).
// 불러오는 동안은 같은 크기의 스켈레톤으로 자리를 잡아 받은 뒤 메뉴가 밀리지 않게 한다(#227)
export default function MypagePage() {
  return (
    // ⚠️ C-56 예외: 번지는 길이 26 은 토큰이 없어 `BottomNavigation` 과 같은 값을 쓴다
    <div className="-mb-[26px] flex-1 bg-gray-0 pb-[26px]">
      <header className="flex h-dimension-64 items-center px-20">
        <h1 className="typo-heading-1-bold text-gray-900">마이페이지</h1>
      </header>
      <div className="flex flex-col gap-12 px-20 py-8">
        <QueryBoundary fallback={<MypageProfileLoading />}>
          <MypageProfile />
        </QueryBoundary>
        <SaveLimitCard />
        <MypageMenu />
      </div>
    </div>
  );
}
