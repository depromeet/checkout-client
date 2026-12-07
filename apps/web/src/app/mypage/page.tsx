import { MypageBackButton } from '@/features/mypage/components/MypageBackButton';
import { MypageMenu } from '@/features/mypage/components/MypageMenu';
import { MypageProfile } from '@/features/mypage/components/MypageProfile';
import { PLACEHOLDER_MEMBER_NAME } from '@/features/mypage/placeholders';

// 마이페이지(COMMON-04 · 논의) — 시안 `COMMON-04 / 마이페이지`. 회색 바탕(시안 #f8f8f8, 변수 없음 → gray-0), 위 8 · 사이 12.
// 프로필 이름은 시안 자리 값 — 회원 조회 API 가 생기면 받은 이름을 넘긴다
export default function MypagePage() {
  return (
    <div className="flex min-h-dvh flex-col gap-12 bg-gray-0 pt-8">
      <h1 className="sr-only">마이페이지</h1>
      <div className="px-20">
        <MypageBackButton />
      </div>
      <MypageProfile name={PLACEHOLDER_MEMBER_NAME} />
      <MypageMenu />
    </div>
  );
}
