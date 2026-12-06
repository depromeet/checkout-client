'use client';

/**
 * 가입 동의 — 고른 약관을 약관 동의(A-4)로 저장하고, 저장되면 로그인 전에 가려던 곳(`?next=`, 없으면 첫 화면)으로 간다.
 * 그리기 · 체크는 `SignupConsentFormView` 가 맡는다.
 */
import { useRouter, useSearchParams } from 'next/navigation';

import { SignupConsentFormView } from '@/features/consent/components/SignupConsentFormView';
import type { TermsType } from '@/features/member/api/terms-type.schema';
import { useAgreeTerms } from '@/features/member/member-queries';
import { toSafeNextPath } from '@/lib/api/session-routes';

export function SignupConsentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const agreeTerms = useAgreeTerms();

  // 동의가 저장되면 이 화면으로 돌아오지 않게 기록을 바꿔 간다
  const handleStart = (termsTypes: readonly TermsType[]) => {
    agreeTerms.mutate(termsTypes, {
      onSuccess: () => router.replace(toSafeNextPath(searchParams.get('next'))),
    });
  };

  return (
    <SignupConsentFormView
      isSaving={agreeTerms.isPending || agreeTerms.isSuccess}
      errorMessage={agreeTerms.error === null ? null : agreeTerms.error.message}
      onStart={handleStart}
    />
  );
}
