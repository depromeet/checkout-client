// 웹뷰가 열려는 주소를 어디서 열지 정한다 — 셸(`WebViewShell`)이 이동마다 부른다.
// 화면은 웹이 맡으므로 우리 웹과 로그인에 필요한 곳만 웹뷰 안에 두고, 나머지는 바깥으로 넘긴다.

/**
 * 웹뷰 안에서 열어야 하는 남의 주소 — 카카오 로그인.
 * 인가 화면을 웹뷰 밖에서 열면 로그인 뒤 BFF 가 심는 쿠키가 웹뷰에 남지 않는다(결정 기록 0011).
 * kauth 는 웹이 보내는 인가 주소(`features/auth/utils.ts`), accounts 는 카카오 계정 로그인 화면이다.
 */
const IN_WEBVIEW_HOSTS = ['kauth.kakao.com', 'accounts.kakao.com'];

const WEB_PROTOCOLS = ['http:', 'https:'];

/** 웹뷰 안에서 열어도 되는 웹 밖 스킴 — iframe 이 처음에 여는 빈 문서 */
const BLANK_PROTOCOLS = ['about:'];

/** 어디서도 열지 않는 스킴 — 주소창 스크립트 실행 */
const BLOCKED_PROTOCOLS = ['javascript:'];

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

export function isIntentUrl(url: string) {
  return url.startsWith(INTENT_PROTOCOL);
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
