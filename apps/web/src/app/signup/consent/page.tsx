import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { ConsentForm } from '@/features/consent/components/ConsentForm';
import { SignupConsentGate } from '@/features/consent/components/SignupConsentGate';
import { SignupConsentHeader } from '@/features/consent/components/SignupConsentHeader';

// 가입 동의(COMMON-03 12/4 확정) — 시안 `COMMON-03 / 가입 동의`, 흰 바탕. 약관 버전이 바뀐 회원에게는 다시 동의 양식을 보인다(`ConsentForm`).
// 로그인 콜백(A-1)과 화면 입구(`MemberGate`, A-5)가 `termsAgreementRequired` 가 참이면 이리로 보낸다(`?next=` 는 동의 뒤 갈 곳).
// 동의를 마친 회원이 직접 오면 `SignupConsentGate` 가 양식을 보이지 않고 보낸다(로그인 안 된 사람은 proxy 가 먼저 보낸다).
export default function SignupConsentPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SignupConsentHeader />
      {/* 머리는 경계 밖 — 내 정보를 못 받아도 뒤로 갈 수 있다(C-17). 경계 안은 브라우저에서만 그려 ?next 를 읽어도 미리 그리기가 멈추지 않는다 */}
      <QueryBoundary fallback={<LoadingStatus />}>
        <SignupConsentGate>
          <ConsentForm />
        </SignupConsentGate>
      </QueryBoundary>
    </div>
  );
}
