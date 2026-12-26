import { WEB_REFRESH_COOKIE } from '@checkout/shared';

import { type SyncReason, toSyncStep } from '@/features/session-sync/utils';
import { ApiError } from '@/lib/api/api-error';
import {
  clearAppSession,
  endAppSession,
  readAppSession,
  renewAppSession,
  startAppSession,
} from '@/lib/app-session/app-session';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';
import { WEB_URL } from '@/lib/config';
import { readWebViewCookie } from '@/lib/webview-cookies';

// 공유 시트가 쓰는 앱 전용 세션을 웹 로그인에 맞춘다 — 웹에 로그인돼 있는 동안만, 그 계정으로 둔다(PRD IMPORT-07, 결정 기록 0025).
// 셸만 부른다. 공유 시트는 맞춰 둔 세션을 읽어 쓴다.

/**
 * 웹 로그인이 끝나거나 바뀔 때마다 하나씩 는다. 요청을 보낼 때와 값이 다르면 그사이 로그아웃했거나 계정이 바뀐 것이라,
 * 늦게 온 세션을 저장하지 않고 버린다(서버 스펙 A-9 "앱이 지킬 것")
 */
let loginTurn = 0;

/** 앞 일이 끝난 때 — 아래 `inOrder` */
let previous: Promise<void> = Promise.resolve();

/** 셸은 화면 · 문구를 만들지 않아 개발 로그로만 남긴다(C-25). 화면을 옮기거나 앱을 다시 열 때 또 맞추고, 그때까지 공유 시트가 앱을 열라는 안내를 보인다 */
function reportFailure(error: unknown) {
  console.warn('앱 세션을 웹 로그인에 맞추지 못했습니다', error);
}

type IsSameLogin = () => boolean;

/** 받기 · 재발급은 온 차례대로 하나씩 한다 — 이동 신호가 겹쳐 와도 세션을 두 번 받지 않게. 차례를 기다리는 동안 로그인이 바뀌었으면 하지 않는다 */
function inOrder(
  work: (isSameLogin: IsSameLogin) => Promise<void>,
): Promise<void> {
  const turn = loginTurn;
  const isSameLogin = () => turn === loginTurn;
  previous = previous
    .then(() => (isSameLogin() ? work(isSameLogin) : undefined))
    .catch(reportFailure);
  return previous;
}

/**
 * 지금까지의 로그인을 닫고 세션을 바로 지운다(`forget`).
 * 진행 중인 요청은 기다리지 않는다 — 그 답은 늦게 와도 버려지고, 새 로그인은 그것이 끝나기 전에 세션을 받는다
 */
function closeLogin(forget: () => Promise<void>): Promise<void> {
  loginTurn += 1;
  previous = Promise.resolve();
  return forget().catch(reportFailure);
}

function readWebRefreshToken(): Promise<string | null> {
  return readWebViewCookie(
    `${WEB_URL.origin}${WEB_REFRESH_COOKIE.path}`,
    WEB_REFRESH_COOKIE.name,
  );
}

/** 웹 로그인으로 새로 받는다. 거절되면(401) 읽은 토큰이 옛것일 수 있어 다시 읽어 한 번만 더 부른다 — 그대로면 또 거절될 뿐이라 부르지 않는다 */
async function startFromWeb(
  webRefreshToken: string,
  isSameLogin: IsSameLogin,
): Promise<void> {
  try {
    await startAppSession(webRefreshToken, isSameLogin);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    const latest = await readWebRefreshToken();
    if (latest === null || latest === webRefreshToken) throw error;
    await startAppSession(latest, isSameLogin);
  }
}

/** 재발급해 보고, 쓸 수 없는 세션이면 웹 로그인으로 새로 받는다 */
async function renewOrStart(
  webRefreshToken: string,
  isSameLogin: IsSameLogin,
): Promise<void> {
  try {
    await renewAppSession();
  } catch (error) {
    // 기다리는 동안 로그아웃했으면 세션이 없는 것이 맞다
    if (!isSameLogin()) return;
    if (!(error instanceof AppSessionEndedError)) throw error;
    await startFromWeb(webRefreshToken, isSameLogin);
  }
}

/** 웹에 로그인돼 있으면 앱 세션을 받거나 재발급한다. 쿠키가 안 읽히는 것만으로는 세션을 끝내지 않는다 — 잠깐 못 읽은 것일 수 있다 */
async function matchWebLogin(
  isOpening: boolean,
  isSameLogin: IsSameLogin,
): Promise<void> {
  const webRefreshToken = await readWebRefreshToken();
  if (webRefreshToken === null) return;
  const session = await readAppSession();
  const step = toSyncStep({ session, isOpening, now: Date.now() });
  if (step === 'start') await startFromWeb(webRefreshToken, isSameLogin);
  if (step === 'renew') await renewOrStart(webRefreshToken, isSameLogin);
}

/** 웹뷰에서 일어난 일에 맞춰 앱 세션을 받거나 · 재발급하거나 · 끝낸다 */
export function syncAppSession(reason: SyncReason): Promise<void> {
  if (reason === 'loggedOut') return closeLogin(endAppSession);
  if (reason !== 'loggedIn')
    return inOrder((isSameLogin) =>
      matchWebLogin(reason === 'opened', isSameLogin),
    );
  // 남은 세션은 다른 계정의 것일 수 있다. 먼저 지운다 — 새로 받지 못해도 앞 계정에 저장되지 않게
  const closed = closeLogin(endAppSession);
  return inOrder(async (isSameLogin) => {
    await closed;
    await matchWebLogin(false, isSameLogin);
  });
}

/** 웹에서 로그아웃했다(브리지 `LOGOUT`, 결정 기록 0020) */
export function endSessionAfterLogout(): Promise<void> {
  return closeLogin(endAppSession);
}

/** 회원 탈퇴가 끝났다(브리지 `WITHDRAW`) — 서버는 그 회원의 토큰을 이미 모두 지워(A-8) 이 기기에서만 비운다 */
export function clearSessionAfterWithdrawal(): Promise<void> {
  return closeLogin(clearAppSession);
}
