// 앱 전용 세션을 웹 로그인에 맞추는 판단 — 웹뷰에서 무슨 일이 있었는지와 지금 세션을 보고 할 일을 정한다(`sync-app-session.ts` 가 부른다).
import {
  type AppSession,
  isRefreshExpired,
  needsReissue,
} from '@/lib/app-session/utils';
import { SHARE_ROUTES } from '@/lib/share-routes';

/** 로그인을 마치고 돌아오는 웹 주소 — 로그인 제공자마다 `/auth/<제공자>/callback` 이다(웹 `AUTH_ROUTES`) */
const LOGIN_CALLBACK_PATTERN = /^\/auth\/[^/]+\/callback$/;

/** 우리 웹의 경로. 다른 곳(카카오 로그인 화면 등)이거나 읽을 수 없으면 null */
function webPathOf(url: string, webOrigin: string): string | null {
  try {
    const { origin, pathname } = new URL(url);
    return origin === webOrigin ? pathname : null;
  } catch {
    return null;
  }
}

/** 웹 로그인이 막 끝나 콜백으로 돌아오는 이동인가 */
export function isLoginCallback(url: string, webOrigin: string): boolean {
  const path = webPathOf(url, webOrigin);
  return path !== null && LOGIN_CALLBACK_PATTERN.test(path);
}

interface WebViewSignal {
  platform: string;
  /** 웹뷰의 어느 신호인가 — `load` 는 `onLoad`, `move` 는 `onNavigationStateChange` */
  kind: 'load' | 'move';
  loading: boolean;
}

/**
 * 웹뷰의 신호가 "그 주소의 화면이 떴다"인가. 두 신호 가운데 OS 마다 하나만 믿는다(react-native-webview 14.0.1). 화면 안 이동(`router.replace`)도 온다.
 * - iOS 는 `onLoad`. `onNavigationStateChange` 는 문서를 열기 직전에도 `loading: false` 로 온다 —
 *   로그인된 채로 연 `/login` 은 서버가 첫 화면으로 보내는데, 그때 믿으면 로그아웃된 줄 알고 멀쩡한 세션을 끝낸다
 * - Android 는 `onNavigationStateChange`. 불러오는 동안 `loading: true` 로 온다. `onLoad` 에는 화면 안 이동이 오지 않는다
 */
export function isPageShown({
  platform,
  kind,
  loading,
}: WebViewSignal): boolean {
  if (loading) return false;
  return kind === (platform === 'ios' ? 'load' : 'move');
}

export type SyncReason =
  /** 앱을 켰거나 다시 열었다 */
  | 'opened'
  /** 웹에서 방금 로그인했다 */
  | 'loggedIn'
  /** 웹이 로그인 화면을 보인다 — 로그아웃 · 만료 · 앱을 다시 깐 뒤 첫 실행 */
  | 'loggedOut'
  /** 웹의 다른 화면으로 옮겼다 */
  | 'moved';

interface WebMove {
  url: string;
  /** 앱을 켠 뒤 처음 뜬 화면인가 */
  isFirstPage: boolean;
  /** 로그인 콜백을 지나온 뒤 처음 뜬 화면인가 */
  isAfterLogin: boolean;
}

/** 웹뷰에 뜬 화면으로 무슨 일이 있었는지 읽는다. 우리 웹이 아니면 null */
export function toSyncReason(
  { url, isFirstPage, isAfterLogin }: WebMove,
  webOrigin: string,
): SyncReason | null {
  const path = webPathOf(url, webOrigin);
  if (path === null) return null;
  if (path === SHARE_ROUTES.login) return 'loggedOut';
  if (isAfterLogin) return 'loggedIn';
  return isFirstPage ? 'opened' : 'moved';
}

export type SyncStep =
  /** 그대로 둔다 */
  | 'keep'
  /** 웹 로그인으로 새로 받는다 */
  | 'start'
  /** 재발급해 보고, 서버가 거절하면 새로 받는다 */
  | 'renew';

interface SyncFacts {
  session: AppSession | null;
  /** 앱을 켰거나 다시 열었나 */
  isOpening: boolean;
  now: number;
}

/**
 * 웹에 로그인돼 있을 때 앱 세션으로 할 일.
 * 앱을 열 때 액세스 토큰이 만료돼 있으면 재발급해 본다. 공유 시트가 재발급 응답을 놓치면 폐기된 토큰만 남는데, 겉으로는 멀쩡해 보여
 * 서버에 보내 봐야 안다. 공유 시트를 한동안 안 써도 앱을 쓰고 있으면 14일이 먼저 끝나지 않게도 한다(PRD COMMON-01).
 */
export function toSyncStep({ session, isOpening, now }: SyncFacts): SyncStep {
  if (session === null || isRefreshExpired(session, now)) return 'start';
  return isOpening && needsReissue(session, now) ? 'renew' : 'keep';
}
