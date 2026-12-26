import { useEffect, useState, useSyncExternalStore } from 'react';

import { clearSession } from '@/lib/api/session';
import { isOpenedFromHistory } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

/** 이 탭에서 가입 동의 양식을 봤고 아직 마치지 않았다는 표시 */
const CONSENT_SEEN_KEY = 'checkout.signupConsentSeen';

// 저장소를 막은 브라우저에서는 표시를 남기지 못한다 — 그러면 뒤로 갔을 때 가입 동의가 다시 뜬다
function readConsentSeen() {
  try {
    return window.sessionStorage.getItem(CONSENT_SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

function writeConsentSeen(isSeen: boolean) {
  try {
    if (isSeen) window.sessionStorage.setItem(CONSENT_SEEN_KEY, '1');
    else window.sessionStorage.removeItem(CONSENT_SEEN_KEY);
  } catch {
    // 위와 같다
  }
}

/** 가입 동의 양식을 보이는 동안 표시를 남긴다 — 입구 `SignupConsentGate` 가 쓴다 */
export function useMarkConsentSeen(isShown: boolean) {
  useEffect(() => {
    if (isShown) writeConsentSeen(true);
  }, [isShown]);
}

// 문서를 연 방법은 바뀌지 않고, 표시는 다시 그릴 때 읽으면 된다
const subscribeNothing = () => () => undefined;
const readIsReturned = () => isOpenedFromHistory() && readConsentSeen();
const readServerIsReturned = () => false;

/**
 * 가입 동의에서 뒤로 가 회원 화면에 닿았으면 이 기기의 로그인을 지우고 로그인 화면으로 보낸다(PRD COMMON-03, #416).
 * 화면의 뒤로 가기(`SignupConsentHeader`)와 같게 한다. 로그인 화면이 방문 기록에 남으면 `useLeaveLoginOnReturn` 이 맡지만,
 * iPhone Safari 의 애플 로그인처럼 남지 않으면 로그인 전에 보던 회원 화면으로 돌아온다 — 그대로 두면 입구가 가입 동의로 다시 보낸다.
 * 가입 동의를 본 탭에서만 한다 — 약관이 바뀐 회원이 뒤로 가기로 들어온 것은 가입 동의로 보내야 한다.
 * @param isConsentPending 가입 동의가 남았나 — 아직 모르면 null
 * @returns 로그인 화면으로 보내는 중인가
 */
export function useCancelSignupOnReturn(
  isConsentPending: boolean | null,
): boolean {
  const isReturned = useSyncExternalStore(
    subscribeNothing,
    readIsReturned,
    readServerIsReturned,
  );
  const [isRestored, setIsRestored] = useState(false);
  const isCanceling = isRestored || (isReturned && isConsentPending === true);

  // 뒤로 가기 캐시에서 되살아나면 로그인하기 전에 받은 내 정보가 남아 있다 — 내 정보 대신 표시로 가른다
  useEffect(() => {
    const handleShow = (event: PageTransitionEvent) => {
      if (event.persisted && readConsentSeen()) setIsRestored(true);
    };
    window.addEventListener('pageshow', handleShow);
    return () => window.removeEventListener('pageshow', handleShow);
  }, []);

  useEffect(() => {
    if (isConsentPending === false && !isRestored) writeConsentSeen(false);
  }, [isConsentPending, isRestored]);

  useEffect(() => {
    if (!isCanceling) return;
    // 지우기가 실패해도 로그인 화면으로 간다 — BFF 는 서버에 닿지 못해도 쿠키를 지운다
    void clearSession()
      .catch(() => undefined)
      .then(() => window.location.replace(ROUTES.login));
  }, [isCanceling]);

  return isCanceling;
}
