'use client';

/**
 * 약관 동의 화면의 양식 고르기 — 처음 가입하면 가입 동의, 약관 버전이 바뀐 회원이면 다시 동의(PRD COMMON-03).
 * 내 정보(A-5)는 둘을 똑같이 "동의가 남음"으로 줘서 동의 상태(A-6)로 가른다.
 * 처음 그릴 때 정한 것을 끝까지 쓴다 — 저장한 뒤 다시 받은 동의 상태로 가르면 옮겨 가는 사이에 다른 양식이 잠깐 보인다.
 */
import { useState } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { ReagreeForm } from '@/features/consent/components/ReagreeForm';
import { SignupConsentForm } from '@/features/consent/components/SignupConsentForm';
import { memberQueries } from '@/features/member/member-queries';
import { toChangedTermsTypes } from '@/features/member/utils';

export function ConsentForm() {
  const { data } = useSuspenseQuery(memberQueries.termsAgreements());
  const [changedTypes] = useState(() => toChangedTermsTypes(data.agreements));

  return changedTypes.length === 0 ? (
    <SignupConsentForm />
  ) : (
    <ReagreeForm changedTypes={changedTypes} />
  );
}
