'use client';

/**
 * 약관 동의 화면의 양식 고르기 — 처음 가입하면 가입 동의, 약관 버전이 바뀐 회원이면 다시 동의(PRD COMMON-03).
 * 내 정보(A-5)는 둘을 똑같이 "동의가 남음"으로 줘서 동의 상태(A-6)로 가른다.
 * 들어올 때마다 동의 상태를 새로 받은 뒤에 정한다 — 버전이 오르기 전에 받아 둔 값이면 모두 동의한 것으로 보여 가입 동의가 뜬다.
 * 한 번 정한 것은 끝까지 쓴다 — 저장한 뒤 다시 받은 동의 상태로 가르면 옮겨 가는 사이에 다른 양식이 잠깐 보인다.
 * C-17 예외: 받아 둔 값이 있으면 경계가 기다리지도 실패를 받지도 않아, 정하기 전의 로딩은 여기서 그리고 실패는 던져 경계에 넘긴다.
 */
import { useState } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { ReagreeForm } from '@/features/consent/components/ReagreeForm';
import { SignupConsentForm } from '@/features/consent/components/SignupConsentForm';
import type { TermsType } from '@/features/member/api/terms-type.schema';
import { memberQueries } from '@/features/member/member-queries';
import { toChangedTermsTypes } from '@/features/member/utils';

export function ConsentForm() {
  // staleTime 0 — 받아 둔 값이 있어도 다시 받는다. 방금(1초 안) 받은 값은 React Query 가 그대로 써 두 번 받지 않는다
  const { data, error, fetchStatus } = useSuspenseQuery({
    ...memberQueries.termsAgreements(),
    staleTime: 0,
  });
  const [changedTypes, setChangedTypes] = useState<TermsType[] | null>(null);

  if (changedTypes === null) {
    // 연결이 끊겨 멈춘 것(`paused`)도 기다린다 — 옛 값으로 정하지 않는다
    if (fetchStatus !== 'idle') return <LoadingStatus />;
    if (error !== null) throw error;
    setChangedTypes(toChangedTermsTypes(data.agreements));
    return null;
  }

  return changedTypes.length === 0 ? (
    <SignupConsentForm />
  ) : (
    <ReagreeForm changedTypes={changedTypes} />
  );
}
