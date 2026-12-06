'use client';

/**
 * 가입 동의 화면 입구 — 가입 동의가 남은 회원에게만 양식을 보인다. 내 정보(A-5)로 가른다(`MemberGate` 의 반대 방향).
 * 로그인 여부는 proxy 가 그리기 전에 가른다 — 로그인 안 된 사람은 여기까지 오지 않는다.
 * - 동의를 이미 마쳤으면(뒤로 가기 · 주소 직접 입력) 양식을 보이지 않고 돌아갈 곳(`?next=`, 없으면 첫 화면)으로 보낸다 —
 *   양식을 다시 눌러 A-4 를 또 저장하지 않게.
 * - 표시는 있는데 세션이 끝났으면 A-5 가 401 → 재발급 실패 → API 클라이언트가 로그인 화면으로 보낸다.
 * 무엇을 할지는 `toSignupConsentGateState`, 그리기는 `MemberGateView` 가 맡는다. 보낼 때는 그리는 도중에 `redirect` 한다(Next 문서).
 */
import { redirect, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';

import { MemberGateView } from '@/features/member/components/MemberGateView';
import { useMemberEntry } from '@/features/member/member-queries';
import { toSignupConsentGateState } from '@/features/member/utils';
import { ApiError } from '@/lib/api/api-error';
import { toSafeNextPath } from '@/lib/api/session-routes';

interface SignupConsentGateProps {
  children: ReactNode;
}

export function SignupConsentGate({ children }: SignupConsentGateProps) {
  const searchParams = useSearchParams();
  const { data, error, status, isFetching, refetch } = useMemberEntry();
  const state = toSignupConsentGateState({
    status,
    isFetching,
    termsAgreementRequired:
      data === undefined ? null : data.termsAgreementRequired,
    errorStatus: error instanceof ApiError ? error.status : null,
  });

  if (state === 'agreed') redirect(toSafeNextPath(searchParams.get('next')));

  return (
    <MemberGateView
      state={state}
      errorMessage={error === null ? null : error.message}
      isRetrying={isFetching}
      onRetry={() => refetch()}
    >
      {children}
    </MemberGateView>
  );
}
