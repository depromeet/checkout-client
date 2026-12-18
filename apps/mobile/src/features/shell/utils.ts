// 셸의 순수 함수 — 웹뷰가 열려는 주소를 어디서 열지, 다른 앱 주소를 어떤 차례로 열지, 웹이 보낸 메시지를 처리할지 정한다(`web-view-shell.tsx` 가 부른다).
// 화면은 웹이 맡으므로 우리 웹과 로그인에 필요한 곳만 웹뷰 안에 두고, 나머지는 바깥으로 넘긴다.
import { parseWebToAppMessage, type WebToAppMessage } from '@checkout/shared';

/**
 * 웹뷰 안에서 열어야 하는 남의 주소 — 카카오 로그인.
 * 인가 화면을 웹뷰 밖에서 열면 로그인 뒤 BFF 가 심는 쿠키가 웹뷰에 남지 않는다(결정 기록 0011).
 * kauth 는 웹이 보내는 인가 주소(`features/auth/utils.ts`), accounts 는 카카오 계정 로그인 화면이다.
 */
const IN_WEBVIEW_HOSTS = ['kauth.kakao.com', 'accounts.kakao.com'];

const WEB_PROTOCOLS = ['http:', 'https:'];

/** 웹뷰 안에서 열어도 되는 웹 밖 스킴 — iframe 이 처음에 여는 빈 문서 */
const BLANK_PROTOCOLS = ['about:'];

/**
 * 어디서도 열지 않는 스킴 — 스크립트 실행(`javascript:`), 주소에 담긴 문서(`data:`), 기기 파일(`file:`).
 * 웹뷰 밖으로 넘기면 OS 가 열 수 있는 앱을 찾아 그대로 연다(장부 C-53).
 */
const BLOCKED_PROTOCOLS = ['javascript:', 'data:', 'file:'];

export type NavigationTarget =
  /** 웹뷰가 그대로 연다 */
  | 'webview'
  /** 인앱 브라우저(iOS SFSafariViewController · Android Custom Tabs)로 연다 — 원문 · 고객센터 폼 같은 남의 사이트 */
  | 'browser'
  /** OS 에 넘긴다 — 카카오톡 같은 다른 앱의 주소 */
  | 'os'
  /** 열지 않는다 */
  | 'block';

interface NavigationRequest {
  url: string;
  /** 웹뷰의 맨 위 문서 이동인가. iOS 만 알려 주고 Android 는 값이 없다(react-native-webview 문서) */
  isTopFrame?: boolean;
}

export function toNavigationTarget(
  { url, isTopFrame }: NavigationRequest,
  webOrigin: string,
): NavigationTarget {
  // iframe 안의 이동(인스타그램 · X 임베드)은 화면을 바꾸지 않으므로 그대로 둔다
  if (isTopFrame === false) return 'webview';

  const parsed = parseUrl(url);
  if (parsed === null) return 'block';
  if (BLOCKED_PROTOCOLS.includes(parsed.protocol)) return 'block';
  if (BLANK_PROTOCOLS.includes(parsed.protocol)) return 'webview';
  if (!WEB_PROTOCOLS.includes(parsed.protocol)) return 'os';
  if (parsed.origin === webOrigin) return 'webview';
  if (IN_WEBVIEW_HOSTS.includes(parsed.hostname)) return 'webview';
  return 'browser';
}

interface IntentUrl {
  /** 앱을 여는 주소 — `intent://host/path#Intent;scheme=kakaotalk;…` 이면 `kakaotalk://host/path` */
  appUrl: string | null;
  /** 앱이 없을 때 열 웹 주소(`S.browser_fallback_url`) */
  fallbackUrl: string | null;
  /** 앱이 없을 때 스토어에서 찾을 패키지 이름(`package`) */
  packageName: string | null;
}

/** Android 의 앱 여는 주소 스킴과, 그 뒤 설정이 시작되는 표시 */
const INTENT_PROTOCOL = 'intent:';
const INTENT_PARAMS_START = '#Intent;';

/** Play 스토어 앱 페이지 주소 — 뒤에 패키지 이름을 붙인다 */
const PLAY_STORE_URL = 'market://details?id=';

function isIntentUrl(url: string) {
  return url.startsWith(INTENT_PROTOCOL);
}

/**
 * intent 를 푼 앱 주소를 OS 에 넘겨도 되나 — 막는 스킴을 intent 안에 숨겨(`scheme=file` 등) 차단을 피하지 못하게 한 번 더 본다(C-53).
 * 웹 주소(`scheme=https;package=…`)는 특정 앱에서 웹 주소를 여는 정상적인 쓰임이라 거르지 않는다.
 */
function isOpenableAppUrl(url: string) {
  const parsed = parseUrl(url);
  return (
    parsed !== null &&
    !BLOCKED_PROTOCOLS.includes(parsed.protocol) &&
    !BLANK_PROTOCOLS.includes(parsed.protocol)
  );
}

export interface OpenStep {
  /** `os` 는 OS 에 넘기고(다른 앱 · 스토어), `browser` 는 인앱 브라우저로 연다 */
  via: 'os' | 'browser';
  url: string;
}

/**
 * 다른 앱 주소를 열 때 차례로 해 볼 일 — 앞의 것이 실패하면 다음으로 간다.
 * Android 의 `intent://` 는 앱 주소 → 대체 웹 주소 → 스토어 순이다(크롬이 intent 주소를 다루는 순서). 대체 웹 주소가 있으면 스토어로 가지 않는다.
 */
export function toOtherAppSteps(url: string): OpenStep[] {
  if (!isIntentUrl(url)) return [{ via: 'os', url }];
  const { appUrl, fallbackUrl, packageName } = parseIntentUrl(url);
  const steps: OpenStep[] = [];
  if (appUrl !== null && isOpenableAppUrl(appUrl)) {
    steps.push({ via: 'os', url: appUrl });
  }
  if (fallbackUrl !== null) {
    steps.push({ via: 'browser', url: fallbackUrl });
  } else if (packageName !== null) {
    steps.push({ via: 'os', url: `${PLAY_STORE_URL}${packageName}` });
  }
  return steps;
}

/**
 * Android 의 `intent://` 주소를 푼다 — 웹뷰는 크롬처럼 이 주소로 앱을 열지 못해 셸이 대신 연다.
 * 모양: `intent://<경로>#Intent;scheme=<스킴>;package=<패키지>;S.browser_fallback_url=<인코딩된 주소>;end`
 */
export function parseIntentUrl(url: string): IntentUrl {
  const empty: IntentUrl = {
    appUrl: null,
    fallbackUrl: null,
    packageName: null,
  };
  if (!isIntentUrl(url)) return empty;
  const paramsIndex = url.indexOf(INTENT_PARAMS_START);
  if (paramsIndex === -1) return empty;

  const path = url.slice(INTENT_PROTOCOL.length, paramsIndex);
  const params = new Map<string, string>();
  for (const part of url
    .slice(paramsIndex + INTENT_PARAMS_START.length)
    .split(';')) {
    const equals = part.indexOf('=');
    if (equals === -1) continue;
    params.set(part.slice(0, equals), part.slice(equals + 1));
  }

  const scheme = params.get('scheme');
  const fallback = params.get('S.browser_fallback_url');
  const fallbackUrl = fallback === undefined ? null : safeDecode(fallback);
  return {
    appUrl: scheme === undefined ? null : `${scheme}:${path}`,
    // 대체 주소도 웹 주소일 때만 쓴다 — 다른 스킴이면 다시 앱 주소라 돌고 돈다
    fallbackUrl:
      fallbackUrl !== null && isWebUrl(fallbackUrl) ? fallbackUrl : null,
    packageName: params.get('package') ?? null,
  };
}

/** 웹 → 앱 메시지마다 셸이 할 일 — 메시지가 늘면 타입 오류로 빠진 곳이 드러난다 */
export type BridgeHandlers = Record<WebToAppMessage['type'], () => void>;

interface ReceivedMessage {
  /** 메시지를 보낸 문서의 주소 */
  url: string;
  data: string;
}

/**
 * 웹뷰가 보낸 메시지를 처리한다(결정 기록 0020). 우리 웹 출처에서 온 것만, 스키마를 통과한 것만 처리하고 나머지는 무시한다.
 * 웹뷰 안에는 카카오 로그인 화면도 뜨고, 다른 페이지도 `window.ReactNativeWebView.postMessage` 를 부를 수 있다(장부 C-53).
 */
export function handleWebMessage(
  { url, data }: ReceivedMessage,
  webOrigin: string,
  handlers: BridgeHandlers,
) {
  const sender = parseUrl(url);
  if (sender === null || sender.origin !== webOrigin) return;
  const message = parseWebToAppMessage(data);
  if (message === null) return;
  handlers[message.type]();
}

function isWebUrl(url: string) {
  const parsed = parseUrl(url);
  return parsed !== null && WEB_PROTOCOLS.includes(parsed.protocol);
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function parseUrl(url: string) {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}
