'use client';

/**
 * 가입 동의 화면 입구 — 가입 동의가 남은 회원에게만 양식을 보인다. 내 정보(A-5)로 가른다(`MemberGate` 의 반대 방향).
 * 로그인 여부는 proxy 가 그리기 전에 가른다 — 로그인 안 된 사람은 여기까지 오지 않는다.
 * - 동의를 이미 마쳤으면(뒤로 가기 · 주소 직접 입력) 양식을 보이지 않고 돌아갈 곳(`?next=`, 없으면 첫 화면)으로 보낸다 —
 *   양식을 다시 눌러 A-4 를 또 저장하지 않게.
 * - 불러오는 중 · 실패는 부르는 쪽(페이지)의 `QueryBoundary` 가 맡는다(C-17). 로그인이 끝나면(재발급 실패) API 클라이언트가 로그인 화면으로 보낸다.
 * C-18 예외: `MemberGate` 와 같은 이유로 그리는 도중 `redirect` 한다.
 */
import { redirect, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { memberQueries } from '@/features/member/member-queries';
import { useMarkConsentSeen } from '@/features/member/useCancelSignupOnReturn';
import { toGateAction } from '@/features/member/utils';
import { toSafeNextPath } from '@/lib/api/session-routes';

interface SignupConsentGateProps {
  children: ReactNode;
}

export function SignupConsentGate({ children }: SignupConsentGateProps) {
  const searchParams = useSearchParams();
  const { data, isFetching } = useSuspenseQuery(memberQueries.me());
  const action = toGateAction(!data.termsAgreementRequired, isFetching);

  // 여기서 뒤로 가 회원 화면에 닿으면 로그인 화면으로 보내려고 남긴다(#416)
  useMarkConsentSeen(action === 'stay');

  if (action === 'leave') redirect(toSafeNextPath(searchParams.get('next')));

  // Tailwind 기본 스타일의 `[hidden]` 은 !important 로 숨겨 `contents` 보다 앞선다
  return (
    <div hidden={action === 'wait'} className="contents">
      {children}
    </div>
  );
}
