import { WithdrawForm } from '@/features/mypage/components/WithdrawForm';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

// 회원탈퇴(COMMON-04) — 시안 `COMMON-04 / 회원 탈퇴 · 사유` → 확인 → 완료 · 실패, 흰 바탕.
// 완료 · 실패 화면에서 왼쪽 위 뒤로 가기가 갈 곳은 PRD 논의 — 정해질 때까지 브라우저 뒤로 가기
export default function MypageWithdrawPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <BackPageHeader>회원탈퇴</BackPageHeader>
      <WithdrawForm />
    </div>
  );
}
