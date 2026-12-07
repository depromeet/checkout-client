import { SignupConsentForm } from '@/features/consent/components/SignupConsentForm';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

// 가입 동의(COMMON-03 12/3 확정) — 시안 `COMMON-03 / 가입 동의`, 흰 바탕.
// 이리로 보내는 것은 로그인 응답(A-1)의 `termsAgreementRequired` 로 — 로그인 콜백은 아직 이 값을 쓰지 않는다.
// 뒤로 가기가 갈 곳은 PRD 논의 — 정해질 때까지 브라우저 뒤로 가기
export default function SignupConsentPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <BackPageHeader>약관 동의</BackPageHeader>
      <SignupConsentForm />
    </div>
  );
}
