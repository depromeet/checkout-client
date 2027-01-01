import { WithdrawForm } from '@/features/mypage/components/WithdrawForm';

// 회원탈퇴(COMMON-04) — 시안 `COMMON-04 / 회원 탈퇴 · 사유` → 확인 → 완료 · 실패, 흰 바탕.
// 완료 화면은 왼쪽 위 뒤로가기를 두지 않아(PRD 12/4) 상단 머리도 `WithdrawForm` 이 단계마다 그린다
export default function MypageWithdrawPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <WithdrawForm from="mypage" />
    </div>
  );
}
