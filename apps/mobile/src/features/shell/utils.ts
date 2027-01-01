// 셸의 순수 함수 — 웹뷰가 열려는 주소를 어디서 열지, 다른 앱 주소를 어떤 차례로 열지, 웹이 보낸 메시지를 처리할지 정한다(`web-view-shell.tsx` 가 부른다).
// 화면은 웹이 맡으므로 우리 웹과 로그인에 필요한 곳만 웹뷰 안에 두고, 나머지는 바깥으로 넘긴다.
import type { PlatformOSType } from 'react-native';

import {
  APP_TO_WEB_RECEIVER,
  type AppToWebMessage,
  parseWebToAppMessage,
  WEB_REFRESH_COOKIE,
  type WebToAppMessage,
} from '@checkout/shared';

/**
 * 웹뷰 안에서 열어야 하는 남의 주소 — 카카오 · 애플 로그인.
 * 인가 화면을 웹뷰 밖에서 열면 로그인 뒤 BFF 가 심는 쿠키가 웹뷰에 남지 않는다(결정 기록 0011).
 * kauth 는 웹이 보내는 인가 주소(`features/auth/utils.ts`), accounts 는 카카오 계정 로그인 화면이다.
 * appleid 는 애플 인가 · 로그인 화면이다. 앱도 웹 로그인을 쓴다(#361).
 */
const IN_WEBVIEW_HOSTS = [
  'kauth.kakao.com',
  'accounts.kakao.com',
  'appleid.apple.com',
];

/**
 * 카카오 JS SDK 가 iOS 에서 카카오톡을 여는 유니버설 링크의 호스트(결정 기록 0024).
 * 모양: `https://talk-apps.kakao.com/scheme/<카카오톡 주소>?…&web=<카카오톡이 없을 때 열 웹 주소>`.
 * 인앱 브라우저로 열면 카카오톡이 열리지 않아 OS 에 넘긴다.
 */
const KAKAO_TALK_LINK_HOST = 'talk-apps.kakao.com';

/**
 * 유니버설 링크에서 카카오톡이 없을 때 열 웹 주소를 담는 칸. SDK 는 `?` 없이 `…/scheme/<인코딩된 주소>&web=<인코딩된 주소>` 로 붙여
 * 주소의 검색 칸(`searchParams`)으로는 읽히지 않는다 — 원문에서 읽는다(카카오 JS SDK 2.7.6 `getIosLoginUniversalLink`)
 */
const KAKAO_TALK_LINK_FALLBACK_PATTERN = /[?&]web=([^&#]*)/;

/** 카카오톡이 깔려 있는지 물을 스킴 — iOS 는 `app.json` 의 `LSApplicationQueriesSchemes` 에 있어야 답한다 */
const KAKAO_TALK_SCHEME = 'kakaotalk://';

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
  /** OS 에 넘긴다 — 카카오톡 같은 다른 앱의 주소, 다른 앱을 여는 유니버설 링크 */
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
  if (parsed.hostname === KAKAO_TALK_LINK_HOST) return 'os';
  return 'browser';
}

/**
 * 밀어서 뒤로 가기를 끄는 웹 화면 — `apps/web/src/lib/routes.ts` 와 맞춘다. 위에 다른 화면을 여는 화면은 넣지 않는다.
 * 하단 탭이 있는 화면과 약관 동의는 여기서 끄지 않고 웹이 막는다(`useBlockEdgeSwipe`) — iOS 는 밀기가 켜진 화면만 떠날 때 사진을 찍어, 끄면 그 위 화면에서 밀 때 뒤가 하얗다.
 */
const SWIPE_BACK_OFF_PATHS = ['/login'];

/** 지금 화면에서 iOS 밀어서 뒤로 가기를 켤지. 남의 주소(카카오 · 애플 로그인)에서는 로그인 화면으로 돌아올 수 있게 켠다 */
export function canSwipeBack(url: string, webOrigin: string): boolean {
  const parsed = parseUrl(url);
  if (parsed === null) return false;
  if (parsed.origin !== webOrigin) return true;
  return !SWIPE_BACK_OFF_PATHS.includes(parsed.pathname);
}

interface IntentUrl {
  /** 앱을 여는 주소 — `intent://host/path#Intent;scheme=kakaotalk;…` 이면 `kakaotalk://host/path` */
  appUrl: string | null;
  /** 앱이 없을 때 열 웹 주소(`S.browser_fallback_url`) */
  fallbackUrl: string | null;
  /** 앱이 없을 때 스토어에서 찾을 패키지 이름(`package`) */
  packageName: string | null;
  /** 스킴 없이 액션으로 여는 intent 의 액션(`action`) — 카카오 JS SDK 의 카카오톡 로그인(결정 기록 0024) */
  action: string | null;
  /** 액션 intent 에 실을 문자열 값(`S.<키>=<값>`, 대체 주소는 뺌). 크롬처럼 값을 풀어서 싣는다 */
  extras: IntentExtra[];
  /** 액션 intent 를 열 때 줄 실행 방식(`launchFlags`) 중 허용한 것 — 없으면 0 */
  launchFlags: number;
}

export interface IntentExtra {
  key: string;
  value: string;
}

/** Android 의 앱 여는 주소 스킴과, 그 뒤 설정이 시작되는 표시 */
const INTENT_PROTOCOL = 'intent:';
const INTENT_PARAMS_START = '#Intent;';

/**
 * OS 에 보내도 되는 액션 intent — 카카오 JS SDK 의 카카오톡 로그인 하나(결정 기록 0024).
 * 액션 intent 는 받을 앱을 고르지 않고 그 액션을 받는 아무 앱이나 열므로, 웹뷰에 뜬 페이지가 고른 액션을 그대로 보내지 않는다(C-53).
 */
const ALLOWED_INTENT_ACTIONS = [
  'com.kakao.talk.intent.action.CAPRI_LOGGED_IN_ACTIVITY',
];

/**
 * 액션 intent 에 넘겨도 되는 실행 방식 — 카카오 SDK 가 주는 값(`launchFlags=0x08880000`) 그대로.
 * 카카오톡 로그인 화면을 카카오톡의 원래 작업과 따로 열어, 승인 뒤 화면이 닫히면 우리 앱으로 돌아오게 한다.
 * 없으면 카카오톡에 열려 있던 채팅방이 남는다(12/20 SM-G781N). 그 밖의 값은 버린다(C-53).
 */
const FLAG_ACTIVITY_NEW_DOCUMENT = 0x00080000;
const FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS = 0x00800000;
const FLAG_ACTIVITY_MULTIPLE_TASK = 0x08000000;
const ALLOWED_LAUNCH_FLAGS =
  FLAG_ACTIVITY_NEW_DOCUMENT |
  FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS |
  FLAG_ACTIVITY_MULTIPLE_TASK;

/** intent 의 문자열 값 표시와, 그중 앱이 없을 때 열 웹 주소 */
const INTENT_STRING_EXTRA_PREFIX = 'S.';
const INTENT_FALLBACK_KEY = 'S.browser_fallback_url';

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

export type OpenStep =
  /** `os` 는 OS 에 넘기고(다른 앱 · 스토어), `browser` 는 인앱 브라우저로, `webview` 는 웹뷰 안에서 연다 */
  | { via: 'os' | 'browser' | 'webview'; url: string }
  /** 앱(`appScheme`)이 깔려 있을 때만 OS 에 넘긴다 — 유니버설 링크는 앱이 없으면 OS 가 사파리로 열어 버린다 */
  | { via: 'installed'; url: string; appScheme: string }
  /** Android 액션 intent 를 보낸다 */
  | {
      via: 'intent';
      action: string;
      extras: IntentExtra[];
      launchFlags: number;
    };

/**
 * 다른 앱이 없을 때 열 웹 주소를 어디서 열까 — 로그인 화면(웹뷰 안에 둬야 하는 곳)이면 웹뷰 안에서, 나머지는 인앱 브라우저로.
 * 카카오톡이 없을 때의 카카오 계정 화면을 브라우저로 열면 로그인 뒤 쿠키가 웹뷰에 남지 않는다(결정 기록 0011).
 */
function toFallbackStep(url: string): OpenStep {
  const parsed = parseUrl(url);
  const inWebView =
    parsed !== null && IN_WEBVIEW_HOSTS.includes(parsed.hostname);
  return { via: inWebView ? 'webview' : 'browser', url };
}

/**
 * 다른 앱 주소를 열 때 차례로 해 볼 일 — 앞의 것이 실패하면 다음으로 간다.
 * Android 의 `intent://` 는 앱 주소 → 대체 웹 주소 → 스토어 순이다(크롬이 intent 주소를 다루는 순서). 대체 웹 주소가 있으면 스토어로 가지 않는다.
 */
export function toOtherAppSteps(url: string): OpenStep[] {
  const kakaoTalkLink = parseKakaoTalkLink(url);
  if (kakaoTalkLink !== null) {
    const steps: OpenStep[] = [
      { via: 'installed', url, appScheme: KAKAO_TALK_SCHEME },
    ];
    if (kakaoTalkLink.fallbackUrl !== null)
      steps.push(toFallbackStep(kakaoTalkLink.fallbackUrl));
    return steps;
  }
  if (!isIntentUrl(url)) return [{ via: 'os', url }];
  const { appUrl, fallbackUrl, packageName, action, extras, launchFlags } =
    parseIntentUrl(url);
  const steps: OpenStep[] = [];
  if (appUrl !== null && isOpenableAppUrl(appUrl)) {
    steps.push({ via: 'os', url: appUrl });
  } else if (
    appUrl === null &&
    action !== null &&
    ALLOWED_INTENT_ACTIONS.includes(action)
  ) {
    steps.push({ via: 'intent', action, extras, launchFlags });
  }
  if (fallbackUrl !== null) {
    steps.push(toFallbackStep(fallbackUrl));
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
    action: null,
    extras: [],
    launchFlags: 0,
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
  const fallback = params.get(INTENT_FALLBACK_KEY);
  const fallbackUrl = fallback === undefined ? null : safeDecode(fallback);
  return {
    appUrl: scheme === undefined ? null : `${scheme}:${path}`,
    // 대체 주소도 웹 주소일 때만 쓴다 — 다른 스킴이면 다시 앱 주소라 돌고 돈다
    fallbackUrl:
      fallbackUrl !== null && isWebUrl(fallbackUrl) ? fallbackUrl : null,
    packageName: params.get('package') ?? null,
    action: params.get('action') ?? null,
    extras: [...params]
      .filter(
        ([key]) =>
          key.startsWith(INTENT_STRING_EXTRA_PREFIX) &&
          key !== INTENT_FALLBACK_KEY,
      )
      .map(([key, value]) => ({
        key: key.slice(INTENT_STRING_EXTRA_PREFIX.length),
        value: safeDecode(value) ?? value,
      })),
    launchFlags: toLaunchFlags(params.get('launchFlags')),
  };
}

/** `launchFlags=0x…` 를 숫자로 — 허용한 실행 방식만 남긴다. 없거나 숫자가 아니면 0 */
function toLaunchFlags(value: string | undefined): number {
  if (value === undefined) return 0;
  const flags = Number(value);
  return Number.isInteger(flags) ? flags & ALLOWED_LAUNCH_FLAGS : 0;
}

/** 카카오톡 유니버설 링크를 푼다 — 아니면 null. 대체 주소는 웹 주소일 때만 쓴다 */
function parseKakaoTalkLink(
  url: string,
): { fallbackUrl: string | null } | null {
  const parsed = parseUrl(url);
  if (
    parsed === null ||
    parsed.protocol !== 'https:' ||
    parsed.hostname !== KAKAO_TALK_LINK_HOST
  )
    return null;
  const match = KAKAO_TALK_LINK_FALLBACK_PATTERN.exec(url);
  const encoded = match === null ? undefined : match[1];
  const fallback = encoded === undefined ? null : safeDecode(encoded);
  return {
    fallbackUrl: fallback !== null && isWebUrl(fallback) ? fallback : null,
  };
}

/**
 * 앱 → 웹 메시지를 웹뷰에서 부를 스크립트(결정 기록 0020 통로). 웹이 받는 쪽(`window.CheckOutBridge.receive`)을 둔 페이지에서만 불리고,
 * 없는 페이지(받는 쪽을 두지 않은 화면 · 카카오 로그인 화면)에서는 아무 일도 없다. 메시지는 JSON 문자열로 한 번 더 감싸 넘긴다.
 */
export function toAppToWebScript(message: AppToWebMessage): string {
  const receiver = `window[${JSON.stringify(APP_TO_WEB_RECEIVER)}]`;
  const data = JSON.stringify(JSON.stringify(message));
  return `(function () { var receiver = ${receiver}; if (receiver && typeof receiver.receive === 'function') receiver.receive(${data}); })(); true;`;
}

/** 앱이 뒤에 있는 상태 — 아직 모르는 상태(`unknown` · null)는 넣지 않는다. 첫 실행의 첫 주소를 붙잡으면 앱이 빈 화면으로 뜬다 */
const APP_AWAY_STATES: (string | null | undefined)[] = [
  'background',
  'inactive',
];

interface HoldRequest {
  platform: PlatformOSType;
  /** 지금 앱 상태 — `AppState.currentState` 는 react-native 타입이 문자열 · null · undefined 로 준다 */
  appState: string | null | undefined;
  target: NavigationTarget;
  isTopFrame?: boolean;
  /** 웹뷰가 알려 주는 이동의 종류. Android 는 늘 `other` 다(react-native-webview 문서) */
  navigationType?: string;
}

/** 폼을 보내며 넘어가는 이동(react-native-webview 의 값) */
const FORM_SUBMIT = 'formsubmit';

/**
 * 앱이 뒤에 있는 동안 웹뷰가 우리 웹의 다른 문서로 넘어가려 하면 앱이 앞으로 올 때까지 붙잡을지.
 * iOS 웹뷰는 뒤에서 불러온 문서를 앞으로 와도 그리지 않아 흰 화면에 멈춘다 — 카카오톡에서 승인하면 카카오 SDK 가 앱이 뒤에 있는 채로
 * 로그인 콜백으로 옮긴다(결정 기록 0024, 2026-12-20 iPhone 14 실측). Android 는 그렇지 않아 붙잡지 않는다.
 * 폼 전송은 붙잡지 않는다 — 앞으로 온 뒤 주소만 다시 열어 폼 내용이 사라진다. 애플은 로그인 결과를 폼으로 돌려보낸다(#388).
 */
export function shouldHoldNavigation({
  platform,
  appState,
  target,
  isTopFrame,
  navigationType,
}: HoldRequest): boolean {
  return (
    platform === 'ios' &&
    APP_AWAY_STATES.includes(appState) &&
    target === 'webview' &&
    isTopFrame === true &&
    navigationType !== FORM_SUBMIT
  );
}

/** 웹뷰가 지금 문서에서 다른 주소로 옮겨 가게 할 스크립트 — 셸이 붙잡았거나 대신 열 주소를 웹뷰 안에서 연다 */
export function toLoadUrlScript(url: string): string {
  return `window.location.assign(${JSON.stringify(url)}); true;`;
}

/**
 * 웹에서 열린 창 · 시트 · 메뉴를 닫는 스크립트. 웹뷰의 `goBack()` 은 사용자가 누르지 않고 쌓인 기록 칸을 건너뛰지만(#431)
 * 페이지가 부르는 `history.back()` 은 건너뛰지 않아, 웹의 닫는 규칙(`useModalHistory`)이 그대로 돈다.
 */
export const CLOSE_MODAL_SCRIPT = 'window.history.back(); true;';

/** 이 상태 코드부터 서비스에 문제가 생긴 것으로 본다 — 404 는 웹이 자기 화면(없는 페이지)을 그린다 */
const SERVER_ERROR_STATUS = 500;

/** 웹이 HTTP 오류로 답했을 때 불러오기 실패 화면을 띄울지 — 우리 웹의 서버 오류만. 카카오 · 애플 화면의 오류는 그쪽 화면이 알린다 */
export function isServiceDown(
  { url, statusCode }: { url: string; statusCode: number },
  webOrigin: string,
): boolean {
  const parsed = parseUrl(url);
  return (
    parsed !== null &&
    parsed.origin === webOrigin &&
    statusCode >= SERVER_ERROR_STATUS
  );
}

/** 로그인이 오가는 경로 — `apps/web/src/lib/api/session-routes.ts` 의 `AUTH_BASE_PATH` 와 맞춘다 */
const AUTH_PATH_PREFIX = `${WEB_REFRESH_COOKIE.path}/`;

/**
 * [다시 불러오기]가 열 주소 — 못 연 우리 웹 화면이면 그 화면, 아니면 첫 화면.
 * 로그인 중에 쓰는 경로(`/auth/…`)와 카카오 · 애플 주소는 한 번 쓰고 버리는 값이 들어 있어 다시 열지 않는다.
 */
export function toRetryUrl(failedUrl: string, webUrl: URL): string {
  const parsed = parseUrl(failedUrl);
  if (parsed === null || parsed.origin !== webUrl.origin) return webUrl.href;
  if (parsed.pathname.startsWith(AUTH_PATH_PREFIX)) return webUrl.href;
  return parsed.href;
}

interface BackPressState {
  /** 불러오기 실패 화면이 떠 있나 — 가려진 웹뷰를 뒤로 보내지 않는다 */
  isLoadFailed: boolean;
  /** 웹에 창 · 시트 · 메뉴가 열려 있나(`MODAL_OPENED` · `MODAL_CLOSED`) */
  isModalOpen: boolean;
  canGoBack: boolean;
  /** 로그인을 마쳤는데 앞 기록(로그인 · 카카오 · 애플 화면)을 아직 지우지 않았나 — 뒤로 가면 로그인 화면이다 */
  hasLoginHistory: boolean;
}

/** Android 뒤로 가기를 받았을 때 할 일 — 열린 창을 닫거나(PRD COMMON-06), 앞 화면으로 가거나, OS 에 맡긴다(앱 닫기) */
export function toBackStep({
  isLoadFailed,
  isModalOpen,
  canGoBack,
  hasLoginHistory,
}: BackPressState): 'close-modal' | 'go-back' | 'leave-app' {
  if (isLoadFailed) return 'leave-app';
  if (isModalOpen) return 'close-modal';
  return canGoBack && !hasLoginHistory ? 'go-back' : 'leave-app';
}

/** 웹 → 앱 메시지마다 셸이 할 일 — 메시지가 늘면 타입 오류로 빠진 곳이 드러난다 */
export type BridgeHandlers = {
  [Type in WebToAppMessage['type']]: (message: MessageByType[Type]) => void;
};

type MessageByType = {
  [Type in WebToAppMessage['type']]: Extract<WebToAppMessage, { type: Type }>;
};

/** 메시지의 종류와 내용이 짝이 맞는 것을 타입이 알게 나눈 함수다 */
function runHandler<Type extends WebToAppMessage['type']>(
  handlers: BridgeHandlers,
  type: Type,
  message: MessageByType[Type],
) {
  handlers[type](message);
}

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
  runHandler(handlers, message.type, message);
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

/** 로그인 화면 · 로그인해야 보는 화면 — `apps/web/src/lib/routes.ts` 와 맞춘다 */
const LOGIN_PATH = '/login';
const MEMBER_PATHS = ['/bulk-import', '/chat', '/collection', '/mypage'];

/**
 * 지금 화면이 로그인의 시작(`login`)인지, 로그인을 마치고 들어온 화면(`member`)인지. 둘 다 아니면 null.
 * 그 사이의 카카오 · 애플 · 가입 동의와 거기서 여는 약관은 null 이다 — 가입 동의에서는 뒤로 가면 로그인 화면이어야 해서(PRD COMMON-03) 마친 것으로 보지 않는다.
 */
export function toLoginStep(
  url: string,
  webOrigin: string,
): 'login' | 'member' | null {
  const parsed = parseUrl(url);
  if (parsed === null || parsed.origin !== webOrigin) return null;
  const { pathname } = parsed;
  if (pathname === LOGIN_PATH) return 'login';
  const isMember = MEMBER_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  return isMember ? 'member' : null;
}

/** 로그인이 어디까지 왔나 — `signed-in` 은 회원 화면에 닿았지만 앞 기록을 아직 지우지 않은 때다 */
export type LoginPhase = 'none' | 'logging-in' | 'signed-in';

/** 웹뷰가 옮겨 간 화면(`toLoginStep`)에 따른 다음 단계. 로그인 화면을 거치지 않고 연 회원 화면은 지울 기록이 없어 `none` 그대로다 */
export function toLoginPhase(
  phase: LoginPhase,
  step: ReturnType<typeof toLoginStep>,
): LoginPhase {
  if (step === 'login') return 'logging-in';
  if (step === 'member' && phase === 'logging-in') return 'signed-in';
  return phase;
}
