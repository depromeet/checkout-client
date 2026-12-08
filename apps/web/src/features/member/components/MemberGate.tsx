'use client';

/**
 * 가입 동의를 마친 회원만 안쪽 화면을 본다 — 내 정보(A-5)로 가른다.
 * 로그인 여부는 proxy 가 그리기 전에 가르고(로그인됨 표시 쿠키), 여기는 서버의 회원 상태만 본다.
 * - 가입 동의가 남았으면(`termsAgreementRequired`) 가입 동의 화면으로 보낸다 — 동의 전에 화면을 떠났거나 약관 버전이 바뀐 회원(PRD COMMON-03).
 * - 받기 전(서버 포함)에는 안쪽을 그려 두되 가린다 — 서버에서 페이지가 아예 안 그려지면 Next 가 그 페이지의 즉시 이동을 검증하지 못해 개발 오류를 띄운다.
 *   그래서 기다리는 `useSuspenseQuery` 대신 `useQuery` 를 쓴다(⚠️ C-17 예외(초안)). `useQuery` 는 서버에서 조회하지 않아 토큰 없는 401 도 없다.
 * - 실패는 `throwOnError` 로 부르는 쪽(레이아웃)의 `QueryErrorBoundary` 에 넘긴다(C-63). 로그인이 끝나면(재발급 실패) API 클라이언트가 로그인 화면으로 보내고 경계는 비워 둔다. 재발급 뒤에도 401 이면 쿠키까지 지우고 로그인 화면으로 보낸다(#67).
 * 창으로 돌아올 때 · 다시 연결될 때는 묻지 않는다 — 탈퇴 완료 화면에서 다시 물으면 401 이라 로그인 화면으로 끌려간다.
 * ⚠️ C-18 예외(초안): 보낼지는 조회 결과로 정해져 핸들러 · 서버에 둘 수 없다(proxy 는 토큰이 없어 A-5 를 모른다) — 그리는 도중 `redirect` 한다(Next 문서).
 */
import { redirect, usePathname } from 'next/navigation';
import { type ReactNode, useSyncExternalStore } from 'react';

import { useQuery } from '@tanstack/react-query';

import { memberQueries } from '@/features/member/member-queries';
import { toGateAction } from '@/features/member/utils';
import { withNextPath } from '@/lib/api/session-routes';
import { ROUTES } from '@/lib/routes';

// 쿼리 문자열은 브라우저 값으로 읽는다(C-18) — useSearchParams 는 서버에서 그릴 때 위에 Suspense 를 요구해 레이아웃이 통째로 묶인다.
// 바뀜을 따로 구독하지 않는다 — 주소가 바뀌면 usePathname 으로 다시 그려지며 다시 읽는다
const subscribe = () => () => {};
const readSearch = () => window.location.search;
const readServerSearch = () => '';

interface MemberGateProps {
  children: ReactNode;
}

export function MemberGate({ children }: MemberGateProps) {
  const pathname = usePathname();
  const search = useSyncExternalStore(subscribe, readSearch, readServerSearch);
  const { data, isFetching } = useQuery({
    ...memberQueries.me(),
    throwOnError: true,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const action =
    data === undefined
      ? 'wait'
      : toGateAction(data.termsAgreementRequired, isFetching);

  if (action === 'leave')
    redirect(withNextPath(ROUTES.signupConsent, `${pathname}${search}`));

  // Tailwind 기본 스타일의 `[hidden]` 은 !important 로 숨겨 `contents` 보다 앞선다
  return (
    <div hidden={action === 'wait'} className="contents">
      {children}
    </div>
  );
}
