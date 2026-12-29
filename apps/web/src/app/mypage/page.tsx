import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { MypageMenu } from '@/features/mypage/components/MypageMenu';
import { MypageProfile } from '@/features/mypage/components/MypageProfile';
import { MypageProfileLoading } from '@/features/mypage/components/MypageProfileLoading';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 마이페이지(COMMON-04) — 시안 `2878:9343`(이름이 "계정 정보"로 붙어 있음). 회색 바탕 `gray/0`,
// 머리는 `App Bar / Type=Center`(뒤로 가기 Ghost · 제목 "마이페이지"), 내용은 위아래 8 · 좌우 20 · 사이 16.
// ⚠️ 임시(#448): 새 시안(5332:12844)은 하단 탭의 MY 라 뒤로 가기가 없지만, 12월 29일 운영 배포 동안은 탭이 아니라 뒤로 가기를 둔다. 배포 뒤 되돌린다.
// 프로필 이름은 프로필이 내 정보(A-5)에서 받는다. 경계는 프로필만 — 프로필이 실패해도 메뉴(로그아웃 등)는 쓸 수 있다(C-17).
// 불러오는 동안은 같은 크기의 스켈레톤으로 자리를 잡아 받은 뒤 메뉴가 밀리지 않게 한다(#227)
export default function MypagePage() {
  return (
    <div className="min-h-dvh bg-gray-0">
      {/* 앞 기록이 없으면 컬렉션으로 — 마이페이지로 오는 링크는 컬렉션 머리(`CollectionHeader`)에만 있다 */}
      <BackPageHeader backHref={ROUTES.collection}>마이페이지</BackPageHeader>
      <div className="flex flex-col gap-16 px-20 py-8">
        <QueryBoundary fallback={<MypageProfileLoading />}>
          <MypageProfile />
        </QueryBoundary>
        <MypageMenu />
      </div>
    </div>
  );
}
