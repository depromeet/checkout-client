import { WithdrawForm } from '@/features/mypage/components/WithdrawForm';

// 다시 동의 화면에서 여는 회원탈퇴(COMMON-03 · 04) — 마이페이지 아래 탈퇴와 같은 화면이다.
// 마이페이지 아래는 입구(`MemberGate`)가 동의가 남은 회원을 동의 화면으로 돌려보내 탈퇴할 수 없어, 입구가 없는 여기에 따로 둔다
export default function SignupWithdrawPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <WithdrawForm from="reagree" />
    </div>
  );
}
