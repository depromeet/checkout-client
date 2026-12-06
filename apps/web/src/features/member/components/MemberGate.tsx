'use client';

/**
 * 가입 동의를 마친 회원만 안쪽 화면을 본다 — 내 정보(A-5)로 가른다.
 * 로그인 여부는 proxy 가 그리기 전에 가르고(로그인됨 표시 쿠키), 여기는 서버의 회원 상태만 본다.
 * - 가입 동의가 남았으면(`termsAgreementRequired`) 가입 동의 화면으로 보낸다 — 동의 전에 화면을 떠났거나 약관 버전이 바뀐 회원(PRD COMMON-03).
 * - 표시는 있는데 세션이 끝났으면 A-5 가 401 → 재발급 실패 → API 클라이언트가 로그인 화면으로 보낸다.
 * 무엇을 할지는 `toMemberGateState`, 그리기는 `MemberGateView` 가 맡는다. 보낼 때는 그리는 도중에 `redirect` 한다(Next 문서).
 */
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { MemberGateView } from '@/features/member/components/MemberGateView';
import { useMemberEntry } from '@/features/member/member-queries';
import { toMemberGateState } from '@/features/member/utils';
import { ApiError } from '@/lib/api/api-error';
import { withNextPath } from '@/lib/api/session-routes';
import { ROUTES } from '@/lib/routes';

interface MemberGateProps {
  children: ReactNode;
}

export function MemberGate({ children }: MemberGateProps) {
  const { data, error, status, isFetching, refetch } = useMemberEntry();
  const state = toMemberGateState({
    status,
    isFetching,
    termsAgreementRequired:
      data === undefined ? null : data.termsAgreementRequired,
    errorStatus: error instanceof ApiError ? error.status : null,
  });

  // 내 정보를 받은 뒤(브라우저)에만 오는 상태라 지금 주소를 window 에서 읽는다 — useSearchParams 를 쓰면 레이아웃 전체가 Suspense 에 묶인다
  if (state === 'needs-consent') {
    const { pathname, search } = window.location;
    redirect(withNextPath(ROUTES.signupConsent, `${pathname}${search}`));
  }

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
