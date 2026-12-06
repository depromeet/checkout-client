import { Suspense } from 'react';

import { SignupConsentForm } from '@/features/consent/components/SignupConsentForm';
import { SignupConsentGate } from '@/features/consent/components/SignupConsentGate';
import { SignupConsentHeader } from '@/features/consent/components/SignupConsentHeader';

// 가입 동의(COMMON-03 12/4 확정) — 시안 `COMMON-03 / 가입 동의`, 흰 바탕.
// 로그인 콜백(A-1)과 화면 입구(`MemberGate`, A-5)가 `termsAgreementRequired` 가 참이면 이리로 보낸다(`?next=` 는 동의 뒤 갈 곳).
// 동의를 마친 회원 · 로그인 안 된 사람이 직접 오면 `SignupConsentGate` 가 양식을 보이지 않고 보낸다.
export default function SignupConsentPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SignupConsentHeader />
      {/* 주소의 ?next 를 읽으므로 요청 때 그린다 — Suspense 밖은 미리 그려 둔다 */}
      <Suspense>
        <SignupConsentGate>
          <SignupConsentForm />
        </SignupConsentGate>
      </Suspense>
    </div>
  );
}
