import { useEffect, useState, useSyncExternalStore } from 'react';

import { getMyInfo } from '@/features/member/member-api';
import { clearSession, isSignedIn } from '@/lib/api/session';

/**
 * 로그인하러 떠났다가 뒤로 가기로 돌아오는 흐름 — `idle` 처음 들어옴 · `leaving` 로그인하러 떠나는 중 ·
 * `checking` 돌아와서 로그인 여부 · 남은 동의를 묻는 중 · `signedOut` 로그인 안 됨
 */
type LoginReturnPhase = 'idle' | 'leaving' | 'checking' | 'signedOut';

/** 가입 동의가 남았는지 묻는 시간 — 그동안 로딩을 보이므로 짧게 끊는다 */
const CONSENT_CHECK_TIMEOUT_MS = 3_000;

/** 떠나기로 했는데 이 화면에 그대로 있으면(이동을 멈춤 · 다른 창에서 열림) 로그인 화면으로 되돌리는 시간 — 재발급 요청과 같게 */
const LEAVE_TIMEOUT_MS = 10_000;

interface LoginReturn {
  /** 로그인 화면을 로딩으로 덮나 */
  isLoading: boolean;
  /** 로그인하러 떠난다 — 로그인 버튼이 이동을 시작할 때 부른다 */
  leave: () => void;
}

// 문서를 연 방법은 바뀌지 않아 구독할 것이 없다
const subscribeNothing = () => () => undefined;
const readIsHistoryLoad = () =>
  window.performance
    .getEntriesByType('navigation')
    .some(
      (entry) =>
        entry instanceof PerformanceNavigationTiming &&
        entry.type === 'back_forward',
    );
const readServerIsHistoryLoad = () => false;

/**
 * 가입 동의가 남은 채 돌아왔으면 이 기기의 로그인을 지우고 true — 가입 동의에서 뒤로 가면 로그인 화면이다(PRD COMMON-03).
 * 화면의 뒤로 가기(`SignupConsentHeader`)와 같게 한다. 지우지 않고 보내면 가입 동의가 다시 뜬다.
 * 모르면(응답 없음 · 시간 초과) false — 보낸 화면의 입구(`MemberGate`)가 다시 가른다
 */
async function cancelPendingSignup(): Promise<boolean> {
  const isPending = await getMyInfo(
    AbortSignal.timeout(CONSENT_CHECK_TIMEOUT_MS),
  ).then(
    (me) => me.termsAgreementRequired,
    () => false,
  );
  // 지우기가 실패해도 로그인 화면을 보인다 — BFF 는 서버에 닿지 못해도 쿠키를 지운다
  if (isPending) await clearSession().catch(() => undefined);
  return isPending;
}

/**
 * 로그인한 뒤 뒤로 가기로 로그인 화면에 돌아오면 `next` 로 보낸다(#398).
 * 뒤로 가기는 브라우저가 저장해 둔 화면을 서버에 묻지 않고 보여 줘서 proxy 가 못 막는다. 돌아오는 길은 둘이다 —
 * 뒤로 가기 캐시에서 되살아나거나(`pageshow` 의 `persisted`), 저장된 문서를 새로 그린다(`back_forward`).
 * 방문 기록의 로그인 화면을 바꿔 끼워서, 한 번 더 뒤로 가면 로그인 화면 앞으로 간다.
 * 떠날 때부터 로딩으로 덮는다 — iPhone 은 밀어서 돌아오는 동안 떠날 때의 화면을 보여 줘서, 덮지 않으면 로그인 화면이 1초쯤 보인다(12/26 실기기).
 */
export function useLeaveLoginOnReturn(next: string): LoginReturn {
  const [phase, setPhase] = useState<LoginReturnPhase>('idle');
  const isHistoryLoad = useSyncExternalStore(
    subscribeNothing,
    readIsHistoryLoad,
    readServerIsHistoryLoad,
  );

  useEffect(() => {
    let active = true;
    const leaveIfSignedIn = async () => {
      const canLeave = (await isSignedIn()) && !(await cancelPendingSignup());
      if (!active) return;
      // 떠나는 동안에도 로딩을 둔다
      if (canLeave) window.location.replace(next);
      else setPhase('signedOut');
    };
    const handleShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setPhase('checking');
      void leaveIfSignedIn();
    };
    if (isHistoryLoad) void leaveIfSignedIn();
    window.addEventListener('pageshow', handleShow);
    return () => {
      active = false;
      window.removeEventListener('pageshow', handleShow);
    };
  }, [isHistoryLoad, next]);

  useEffect(() => {
    if (phase !== 'leaving') return;
    const id = window.setTimeout(() => setPhase('signedOut'), LEAVE_TIMEOUT_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  return {
    isLoading:
      phase === 'leaving' ||
      phase === 'checking' ||
      (phase === 'idle' && isHistoryLoad),
    leave: () => setPhase('leaving'),
  };
}
