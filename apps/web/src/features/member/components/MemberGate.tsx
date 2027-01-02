'use client';

/**
 * 가입 동의를 마친 회원만 안쪽 화면을 본다 — 내 정보(A-5)로 가른다.
 * 로그인 여부는 proxy 가 그리기 전에 가르고(로그인됨 표시 쿠키), 여기는 서버의 회원 상태만 본다.
 * - 가입 동의가 남았으면(`termsAgreementRequired`) 가입 동의 화면으로 보낸다 — 동의 전에 화면을 떠났거나 약관 버전이 바뀐 회원(PRD COMMON-03).
 *   그 가입 동의에서 뒤로 가 돌아온 것이면 다시 보내지 않고 로그인 화면으로 보낸다(`useCancelSignupOnReturn`).
 * - 받기 전(서버 포함)에는 안쪽을 그려 두되 가리고 로딩을 보인다 — 서버에서 페이지가 아예 안 그려지면 Next 가 그 페이지의 즉시 이동을 검증하지 못해 개발 오류를 띄운다.
 *   그래서 기다리는 `useSuspenseQuery` 대신 `useQuery` 를 쓴다(C-17 예외). `useQuery` 는 서버에서 조회하지 않아 토큰 없는 401 도 없다.
 * - 실패는 `throwOnError` 로 부르는 쪽(레이아웃)의 `QueryErrorBoundary` 에 넘긴다(C-17). 로그인이 끝나면(재발급 실패) API 클라이언트가 로그인 화면으로 보내고 경계는 비워 둔다. 재발급 뒤에도 401 이면 쿠키까지 지우고 로그인 화면으로 보낸다(#67).
 * 창으로 돌아올 때 · 다시 연결될 때는 묻지 않는다 — 탈퇴 완료 화면에서 다시 물으면 401 이라 로그인 화면으로 끌려간다.
 * 앱으로 돌아올 때는 탈퇴한 경우만 빼고 `AppReturnRefresher` 가 다시 받게 한다. 이미 들여보낸 뒤 다시 받다 실패하면 경계에 넘기지 않는다 —
 * 연결이 잠깐 나쁠 때 돌아왔다고 쓰던 화면이 오류로 바뀌지 않게 받아 둔 값으로 계속 둔다.
 * C-18 예외: 보낼지는 조회 결과로 정해져 핸들러 · 서버에 둘 수 없다(proxy 는 토큰이 없어 A-5 를 모른다) — 그리는 도중 `redirect` 한다(Next 문서).
 */
import { redirect } from 'next/navigation';
import { type ReactNode, useSyncExternalStore } from 'react';

import { useQuery } from '@tanstack/react-query';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { memberQueries } from '@/features/member/member-queries';
import { useCancelSignupOnReturn } from '@/features/member/useCancelSignupOnReturn';
import { toGateAction } from '@/features/member/utils';
import { withNextPath } from '@/lib/api/session-routes';
import { ROUTES } from '@/lib/routes';

// 돌아올 곳(지금 주소)은 브라우저 값으로 읽는다(C-18 `useSyncExternalStore`). 라우터 훅은 쓰지 않는다 —
// useSearchParams 는 늘, usePathname 은 동적 주소(`[itemId]`) 아래에서 미리 그리기를 멈춰 레이아웃 위에 Suspense 를 요구하는데,
// 그러면 서버가 안쪽 대신 대체 화면을 그려 "안쪽을 그려 두고 가린다"가 깨진다(#104).
// 서버 값은 빈 주소지만 쓰이지 않는다 — 보내기는 내 정보를 받은 뒤에만 일어나고 `useQuery` 는 서버에서 조회하지 않는다.
// 바뀜을 따로 구독하지 않는다 — 내 정보가 바뀌어 다시 그릴 때마다 그때의 주소를 다시 읽는다.
// ⚠️ 브라우저 주소는 링크 이동이 화면에 반영된 뒤에 바뀐다. 이동 중에 보내기가 처음 정해지면 이전 주소가 달린다.
// 지금은 그런 경우가 없다 — 떠 있는 입구의 내 정보가 바뀌면 지금 화면에서 다시 그려(이전 주소가 맞다),
// 입구가 없는 화면(가입 동의 · 약관 문서)에는 회원 화면으로 가는 링크가 없고, 뒤로 가기는 주소가 먼저 바뀐다.
// 약관 문서 머리 [뒤로 가기]는 앞 기록이 없을 때 회원 화면으로 바꿔 끼우는데(`BackPageHeader`), 주소로 바로 들어온 탭이라
// 내 정보 캐시가 없어 받은 뒤에 정해진다 — 그때는 주소가 이미 바뀌어 있다.
// 입구 없는 화면에 회원 화면 링크를 두면 이 전제를 다시 본다
const subscribe = () => () => {};
const readPath = () => `${window.location.pathname}${window.location.search}`;
const readServerPath = () => '';

interface MemberGateProps {
  children: ReactNode;
}

export function MemberGate({ children }: MemberGateProps) {
  const path = useSyncExternalStore(subscribe, readPath, readServerPath);
  // 첫 그리기는 서버가 보낸 HTML(로딩)과 같아야 한다 — 내 정보가 먼저 와서 어긋나면 React 가 안쪽 화면의 `Activity` 에서 끝없이 다시 그려 로딩에서 멈춘다(#527)
  const isBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { data, isFetching } = useQuery({
    ...memberQueries.me(),
    throwOnError: (_error, query) => query.state.data === undefined,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const isCanceling = useCancelSignupOnReturn(
    data === undefined || isFetching ? null : data.termsAgreementRequired,
  );
  const action =
    !isBrowser || data === undefined || isCanceling
      ? 'wait'
      : toGateAction(data.termsAgreementRequired, isFetching);

  if (action === 'leave') redirect(withNextPath(ROUTES.signupConsent, path));

  // 기다리는 동안은 로딩을 보인다 — 서버도 이 상태로 그려 JS 를 받기 전(첫 접근 · 새로 고침)부터 보인다(#180).
  // Tailwind 기본 스타일의 `[hidden]` 은 !important 로 숨겨 `contents` 보다 앞선다
  return (
    <>
      {action === 'wait' && <LoadingStatus />}
      <div hidden={action === 'wait'} className="contents">
        {children}
      </div>
    </>
  );
}
