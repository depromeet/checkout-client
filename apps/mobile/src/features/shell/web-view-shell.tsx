import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Linking,
  Platform,
  StyleSheet,
  View,
} from 'react-native';

import * as IntentLauncher from 'expo-intent-launcher';
import * as SplashScreen from 'expo-splash-screen';
import * as WebBrowser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type {
  ShouldStartLoadRequest,
  WebViewErrorEvent,
  WebViewHttpErrorEvent,
  WebViewMessageEvent,
  WebViewOpenWindowEvent,
} from 'react-native-webview/lib/WebViewTypes';

import type { WebToAppMessage } from '@checkout/shared';

import {
  clearSessionAfterWithdrawal,
  endSessionAfterLogout,
} from '@/features/session-sync/sync-app-session';
import { useSessionSync } from '@/features/session-sync/use-session-sync';
import { LoadFailureScreen } from '@/features/shell/load-failure-screen';
import {
  canSwipeBack,
  CLOSE_MODAL_SCRIPT,
  handleWebMessage,
  type IntentExtra,
  isServiceDown,
  type LoginPhase,
  type NavigationTarget,
  type OpenStep,
  shouldHoldNavigation,
  toAppToWebScript,
  toBackStep,
  toLoadUrlScript,
  toLoginPhase,
  toLoginStep,
  toNavigationTarget,
  toOtherAppSteps,
  toRetryUrl,
} from '@/features/shell/utils';
import { APP_USER_AGENT, WEB_URL } from '@/lib/config';
import { isSharedFileUrl, sharePathFromUrl } from '@/lib/share-routes';
import { deleteSharedFile, readSharedFilePart } from '@/lib/shared-file';
import { flushWebViewCookies } from '@/lib/webview-cookies';

// 스플래시는 첫 화면이 뜨거나 불러오지 못했을 때 셸이 내린다 — 기본은 RN 이 뜨자마자 내려가 흰 화면이 낀다(PRD COMMON-10)
void SplashScreen.preventAutoHideAsync();

// react-native-webview 14.0.1 의 타입은 추가 속성 제네릭 기본값이 `undefined` 라 속성 타입이 never 가 된다 — 빈 객체로 정한다
type ShellWebView = WebView<object>;

type SharedFileRequest = Extract<
  WebToAppMessage,
  { type: 'READ_SHARED_FILE' }
>['payload'];

/** 웹뷰를 띄우고 화면이 다 뜨기를 기다리는 시간 — 서버가 응답 없이 멈추면 웹뷰가 실패를 알리지 않아 셸이 끊는다(결정 기록 0032) */
const LOAD_TIMEOUT_MS = 15_000;

/**
 * 로그인을 마친 뒤 이동 · 창 닫힘이 이만큼 없으면 앞 기록을 지운다.
 * 첫 화면에 닿는 순간 저장 방법 안내가 같이 떠 칸을 쌓는데, 열림 메시지는 그보다 늦게 온다(7~84ms, 2027-01-02 Android 에뮬레이터)
 */
const LOGIN_HISTORY_QUIET_MS = 500;

/**
 * 앱 화면 전체 — 웹(`apps/web`)을 웹뷰 하나로 띄운다. 화면 · 탭 · 세션은 웹이 맡는다(결정 기록 0011).
 * 스플래시를 첫 화면이 뜰 때까지 두고, 웹을 아예 불러오지 못하면 실패 화면으로 덮는다(0032).
 * 공유 시트가 지정한 화면 열기, 외부 주소 넘기기, Android 뒤로 가기 · iOS 밀어서 뒤로 가기, 위 안전 영역, 죽은 웹뷰 복구를 맡는다.
 * 웹이 보낸 메시지를 받고(결정 기록 0020) 사용자 에이전트에 앱 표시를 덧붙여 웹이 앱 안인지 알게 한다(0021).
 * 웹 로그인이 바뀌면 공유 시트가 쓰는 앱 전용 세션을 맞춘다(0025, `useSessionSync`).
 * 위 안전 영역(상태 표시줄 · 노치)은 웹이 비우지 않아서, 셸이 웹뷰를 그 아래부터 둔다. Android 웹뷰는 그래도 웹에 위 안전 영역을 상태 표시줄 높이로 주므로
 * 웹은 `env(safe-area-inset-top)` 을 쓰지 않는다(결정 기록 0019).
 * 아래 안전 영역(홈 바)은 웹이 `env(safe-area-inset-bottom)` 으로 하단 탭 · CTA 에서 비우므로 웹뷰를 끝까지 깐다.
 */
export function WebViewShell() {
  const webViewRef = useRef<ShellWebView>(null);
  const canGoBackRef = useRef(false);
  // 웹에 창 · 시트 · 메뉴가 열려 있나 — 웹이 메시지로 알려 준다
  const isModalOpenRef = useRef(false);
  // 로그인이 어디까지 왔나 — 회원 화면에 닿으면 로그인 기록을 지운다(Android)
  const loginPhaseRef = useRef<LoginPhase>('none');
  // 로그인 기록을 지우려고 잠잠해지기를 기다리는 타이머
  const loginHistoryTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [startUrl, setStartUrl] = useState<string | null>(null);
  // 렌더 프로세스가 죽었거나 공유 시트에서 같은 경로를 다시 열 때도 웹뷰를 새로 띄운다
  const [webViewKey, setWebViewKey] = useState(0);
  const [isSwipeBackOn, setIsSwipeBackOn] = useState(false);
  const insets = useSafeAreaInsets();
  // 앱이 뒤에 있는 동안 붙잡아 둔 이동 주소 — 앞으로 오면 연다(shouldHoldNavigation)
  const heldUrlRef = useRef<string | null>(null);
  const sessionSync = useSessionSync();
  // 못 연 주소 — 있으면 실패 화면으로 웹뷰를 덮는다. 다시 불러와 화면이 뜰 때까지 덮어 둔다
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  // 웹뷰를 새로 띄운 뒤 실패했나 — 서버 오류는 오류 문서가 다 뜨면 `onLoad` 도 와서, 그것을 성공으로 보지 않으려고 쥔다
  const hasFailedRef = useRef(false);
  const isLoadFailedRef = useRef(false);
  // 지금 웹뷰가 다 뜨기를 기다리는 타이머 — 뜨거나 실패하면 멈춘다
  const loadTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** 웹뷰를 버리고 새로 띄운다 — 앞 웹뷰의 기록 · 열린 창 · 실패는 이어지지 않는다 */
  function resetWebView() {
    canGoBackRef.current = false;
    isModalOpenRef.current = false;
    loginPhaseRef.current = 'none';
    hasFailedRef.current = false;
    setWebViewKey((key) => key + 1);
  }

  function showLoadFailure(url: string) {
    isLoadFailedRef.current = true;
    setFailedUrl(url);
    setIsRetrying(false);
    SplashScreen.hide();
  }

  function handleLoadFail(url: string) {
    clearTimeout(loadTimerRef.current);
    hasFailedRef.current = true;
    showLoadFailure(url);
  }

  function handleLoadSuccess() {
    clearTimeout(loadTimerRef.current);
    SplashScreen.hide();
    if (hasFailedRef.current) return;
    isLoadFailedRef.current = false;
    setFailedUrl(null);
    setIsRetrying(false);
  }

  function handleRetry() {
    if (failedUrl === null) return;
    setIsRetrying(true);
    setStartUrl(toRetryUrl(failedUrl, WEB_URL));
    resetWebView();
  }

  function handleError(event: WebViewErrorEvent) {
    // 라이브러리의 기본 오류 화면을 띄우지 않는다
    event.preventDefault();
    handleLoadFail(event.nativeEvent.url);
  }

  function handleHttpError({ nativeEvent }: WebViewHttpErrorEvent) {
    if (isServiceDown(nativeEvent, WEB_URL.origin))
      handleLoadFail(nativeEvent.url);
  }

  // 웹뷰를 띄울 때마다(처음 · 다시 불러오기 · 공유 시트) 시간을 잰다. `hasFailedRef` 는 세우지 않는다 — 늦게라도 다 뜨면 실패 화면을 걷는다
  const handleLoadTimeout = useEffectEvent(showLoadFailure);
  useEffect(() => {
    if (startUrl === null) return;
    loadTimerRef.current = setTimeout(
      () => handleLoadTimeout(startUrl),
      LOAD_TIMEOUT_MS,
    );
    return () => clearTimeout(loadTimerRef.current);
  }, [startUrl, webViewKey]);

  // 앱이 꺼져 있으면 첫 주소부터 공유 시트가 요청한 화면으로 연다.
  // 이미 떠 있는 앱에 새 요청이 먼저 도착하면 늦게 온 첫 주소로 덮어쓰지 않는다.
  useEffect(() => {
    let active = true;
    let hasNewUrl = false;
    const subscription = Linking.addEventListener('url', ({ url }) => {
      const path = sharePathFromUrl(url);
      if (path === null) return;
      hasNewUrl = true;
      // 이전 웹뷰에서 보류한 이동이 앱 복귀 시 공유 시트의 새 목적지를 덮지 않게 한다.
      heldUrlRef.current = null;
      canGoBackRef.current = false;
      isModalOpenRef.current = false;
      loginPhaseRef.current = 'none';
      hasFailedRef.current = false;
      // 실패 화면이 떠 있으면 새 화면이 뜰 때까지 로딩으로 둔다 — [다시 불러오기]가 앞서 못 연 주소로 새 목적지를 덮지 않게
      if (isLoadFailedRef.current) setIsRetrying(true);
      setStartUrl(WEB_URL.origin + path);
      setWebViewKey((key) => key + 1);
    });
    void Linking.getInitialURL()
      .catch(() => null)
      .then((url) => {
        if (!active) return;
        // 공유받은 파일을 쓰다 말고 꺼졌던 앱이면 그 파일을 지운다. 켜지는 사이 새로 공유받은 파일은 남긴다
        if (!isSharedFileUrl(url ?? null) && !hasNewUrl) deleteSharedFile();
        const path = sharePathFromUrl(url ?? null);
        const initialUrl = path === null ? WEB_URL.href : WEB_URL.origin + path;
        setStartUrl((current) => current ?? initialUrl);
      });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  // Android 하드웨어 뒤로 가기 — 웹에 창 · 시트 · 메뉴가 열려 있으면 그것만 닫고(PRD COMMON-06), 웹 기록이 있으면 뒤로 가고, 없으면 기본 동작(앱 닫기).
  // 메시지를 보내지 않는 옛 웹의 창은 웹 기록으로 닫힌다(#178)
  // 앱이 켜질 때 한 번만 등록한다 — 나중에 등록한 쪽이 먼저 받아서, 다시 등록하면 앱이 뒤에 있어도 공유 시트보다 먼저 받는다(결정 기록 0027)
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        const webView = webViewRef.current;
        if (webView === null) return false;
        const step = toBackStep({
          isLoadFailed: isLoadFailedRef.current,
          isModalOpen: isModalOpenRef.current,
          canGoBack: canGoBackRef.current,
          hasLoginHistory: loginPhaseRef.current === 'signed-in',
        });
        if (step === 'leave-app') return false;
        if (step === 'close-modal')
          webView.injectJavaScript(CLOSE_MODAL_SCRIPT);
        else webView.goBack();
        return true;
      },
    );
    return () => subscription.remove();
  }, []);

  // 앱이 다시 앞으로 오면(다른 앱 · 홈에서 돌아옴) 웹에 알린다 — Android 웹뷰는 이때 페이지에 가려짐 · 보임 신호를 주지 않아
  // 웹이 카카오톡에서 돌아온 순간을 모른다(결정 기록 0024). 처음 켤 때는 알리지 않는다
  // 뒤에 있는 동안 붙잡아 둔 이동이 있으면 알린 다음에 연다 — 웹이 로딩 화면을 먼저 그린 채 넘어가게
  useEffect(() => {
    let previous = AppState.currentState;
    const subscription = AppState.addEventListener('change', (next) => {
      const cameBack = previous !== 'active' && next === 'active';
      previous = next;
      const webView = webViewRef.current;
      if (!cameBack || webView === null) return;
      webView.injectJavaScript(toAppToWebScript({ type: 'APP_ACTIVE' }));
      const heldUrl = heldUrlRef.current;
      if (heldUrl === null) return;
      heldUrlRef.current = null;
      webView.injectJavaScript(toLoadUrlScript(heldUrl));
    });
    return () => subscription.remove();
  }, []);

  // 백그라운드로 갈 때 웹뷰 쿠키를 디스크에 바로 쓴다 — 웹이 fetch 로 재발급해 바뀐 리프레시 쿠키는 웹뷰가 스스로 쓰기 전(약 30초)에
  // 앱이 죽으면 옛 토큰이 남아, 다음 실행의 재발급이 401 로 로그아웃된다(#337, Android 만 — iOS 는 남는다)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') flushWebViewCookies();
    });
    return () => subscription.remove();
  }, []);

  // 백그라운드에서 OS 가 웹뷰 프로세스를 정리하면 라이브러리는 이벤트만 보내 빈 화면이 남는다(react-native-webview 14.0.1, PR #319 리뷰)
  // iOS 는 같은 웹뷰를 다시 불러오면 되고, Android 는 죽은 웹뷰를 버리고 새로 만든다(첫 주소부터 다시 연다)
  function handleContentProcessDidTerminate() {
    const webView = webViewRef.current;
    if (webView === null) return;
    webView.reload();
  }

  // 로그인을 마치고 회원 화면에 닿으면 그 앞 기록(로그인 · 카카오 · 애플 화면)을 지운다 — 남으면 챗봇에서 뒤로 가기를 눌렀을 때
  // 앱이 닫히지 않고, 로그인 화면으로 갔다가 웹이 돌려보내 챗봇이 다시 나온다(#398). iOS 웹뷰에는 기록을 지우는 기능이 없고 뒤로 가기로 앱을 닫지도 않는다
  // 창이 열려 있으면 닫힌 뒤로 미룬다 — 창이 쌓은 칸의 앞 기록까지 지우면 뒤로 가기가 갈 곳이 없어 창이 닫히지 않는다(#532)
  function forgetLoginHistory() {
    if (loginPhaseRef.current !== 'signed-in' || isModalOpenRef.current) return;
    // 타입은 Android 에만 있는 기능이라 없을 수 있다고 본다
    const webView = webViewRef.current;
    if (webView === null || webView.clearHistory === undefined) return;
    webView.clearHistory();
    loginPhaseRef.current = 'none';
    canGoBackRef.current = false;
  }

  /** 이동하거나 창이 닫힐 때마다 다시 기다린다 — 버튼으로 닫은 창은 닫힘 메시지를 보낸 뒤에 칸을 걷는다(웹 `useModalHistory`) */
  function forgetLoginHistoryWhenQuiet() {
    clearTimeout(loginHistoryTimerRef.current);
    if (loginPhaseRef.current !== 'signed-in') return;
    loginHistoryTimerRef.current = setTimeout(
      forgetLoginHistory,
      LOGIN_HISTORY_QUIET_MS,
    );
  }

  function noteLoginStep(url: string) {
    if (Platform.OS !== 'android') return;
    loginPhaseRef.current = toLoginPhase(
      loginPhaseRef.current,
      toLoginStep(url, WEB_URL.origin),
    );
    forgetLoginHistoryWhenQuiet();
  }

  /** 웹이 부탁한 구간을 공유받은 파일에서 읽어 돌려준다(결정 기록 0038) */
  async function sendSharedFilePart({
    requestId,
    offset,
    length,
  }: SharedFileRequest) {
    const part = await readSharedFilePart(offset, length);
    const webView = webViewRef.current;
    if (webView === null) return;
    webView.injectJavaScript(
      toAppToWebScript({
        type: 'SHARED_FILE_PART',
        payload: { requestId, part },
      }),
    );
  }

  // 웹 → 앱 메시지 — 우리 웹이 보낸 것만 처리한다. `onMessage` 가 있어야 웹뷰가 페이지에 `window.ReactNativeWebView` 를 넣는다
  function handleMessage(event: WebViewMessageEvent) {
    handleWebMessage(event.nativeEvent, WEB_URL.origin, {
      ...SESSION_HANDLERS,
      MODAL_OPENED: () => {
        isModalOpenRef.current = true;
      },
      MODAL_CLOSED: () => {
        isModalOpenRef.current = false;
        forgetLoginHistoryWhenQuiet();
      },
      READ_SHARED_FILE: ({ payload }) => void sendSharedFilePart(payload),
      DELETE_SHARED_FILE: deleteSharedFile,
    });
  }

  // 다른 앱이 없을 때의 대체 주소(카카오 계정 화면)를 이 웹뷰에서 연다 — 로그인 쿠키가 웹뷰에 남게(결정 기록 0024)
  function loadInWebView(url: string) {
    const webView = webViewRef.current;
    if (webView === null) return;
    webView.injectJavaScript(toLoadUrlScript(url));
  }

  /** 웹뷰 밖으로 나갈 주소를 판정대로 연다. 열지 못하면 웹에 알려 웹이 토스트를 띄운다(PRD COMMON-06, 결정 기록 0020) */
  async function openOutside(
    target: Exclude<NavigationTarget, 'webview'>,
    url: string,
  ) {
    if (target === 'block') return;
    const opened =
      target === 'browser'
        ? await openInBrowser(url)
        : await openInOtherApp(url, loadInWebView);
    const webView = webViewRef.current;
    if (opened || webView === null) return;
    webView.injectJavaScript(toAppToWebScript({ type: 'OPEN_LINK_FAILED' }));
  }

  // 웹뷰가 주소를 열기 전마다 불린다. Android 는 첫 주소(startUrl)에는 부르지 않는다(react-native-webview 문서)
  function handleShouldStartLoad(request: ShouldStartLoadRequest) {
    const target = toNavigationTarget(request, WEB_URL.origin);
    const hold = shouldHoldNavigation({
      platform: Platform.OS,
      appState: AppState.currentState,
      target,
      isTopFrame: request.isTopFrame,
      navigationType: request.navigationType,
    });
    if (hold) {
      heldUrlRef.current = request.url;
      return false;
    }
    if (target === 'webview') {
      if (request.isTopFrame !== false) sessionSync.noteRequest(request.url);
      return true;
    }
    void openOutside(target, request.url);
    return false;
  }

  // 새 창으로 열려는 링크(`target="_blank"` — 원문 보기 · 관련 저장물 · 고객센터 폼)
  function handleOpenWindow(event: WebViewOpenWindowEvent) {
    const url = event.nativeEvent.targetUrl;
    const target = toNavigationTarget({ url }, WEB_URL.origin);
    if (target !== 'webview') {
      void openOutside(target, url);
      return;
    }
    // 우리 웹을 새 창으로 열려는 경우 — 창을 늘리지 않고 지금 웹뷰에서 연다
    loadInWebView(url);
  }

  if (startUrl === null) return null;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* 실패 화면이 덮은 동안 화면 읽기 도구가 뒤의 웹 문서를 읽지 않게 숨긴다 */}
      <View style={styles.web} aria-hidden={failedUrl !== null}>
        <WebView<object>
          key={webViewKey}
          ref={webViewRef}
          source={{ uri: startUrl }}
          applicationNameForUserAgent={APP_USER_AGENT}
          // 모든 스킴을 셸의 판정(handleShouldStartLoad)으로 받는다 — 기본값(http · https)이면 다른 앱 주소를 OS 가 먼저 가져간다
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={handleShouldStartLoad}
          onOpenWindow={handleOpenWindow}
          onMessage={handleMessage}
          onLoad={({ nativeEvent }) => {
            handleLoadSuccess();
            sessionSync.noteSignal('load', nativeEvent);
          }}
          onError={handleError}
          onHttpError={handleHttpError}
          onNavigationStateChange={(navigation) => {
            canGoBackRef.current = navigation.canGoBack;
            noteLoginStep(navigation.url);
            setIsSwipeBackOn(canSwipeBack(navigation.url, WEB_URL.origin));
            sessionSync.noteSignal('move', navigation);
          }}
          onContentProcessDidTerminate={handleContentProcessDidTerminate}
          onRenderProcessGone={resetWebView}
          // iOS 키보드 위 이전 · 다음 · 완료 막대를 숨긴다 — 웹에서는 못 끄고, 그만큼 입력 화면이 가려졌다(#367)
          hideKeyboardAccessoryView
          // iOS 화면 왼쪽 끝을 밀어 뒤로 가기 — 라이브러리 기본값은 꺼짐이다. 로그인에서는 끈다(canSwipeBack)
          allowsBackForwardNavigationGestures={isSwipeBackOn}
          webviewDebuggingEnabled={__DEV__}
        />
      </View>
      {failedUrl !== null && (
        <LoadFailureScreen isRetrying={isRetrying} onRetry={handleRetry} />
      )}
    </View>
  );
}

/** 웹에서 로그아웃 · 탈퇴하면 공유 시트가 쓰는 앱 전용 세션도 끊는다(결정 기록 0025) */
const SESSION_HANDLERS = {
  LOGOUT: endSessionAfterLogout,
  WITHDRAW: clearSessionAfterWithdrawal,
};

/** 인앱 브라우저로 연다. 열었으면 true — 이미 하나가 열려 있어도 실패로 오지 않는다(expo-web-browser 58 iOS 는 `locked` 로 답한다) */
async function openInBrowser(url: string) {
  return WebBrowser.openBrowserAsync(url).then(
    () => true,
    () => {
      console.warn('인앱 브라우저를 열지 못했습니다', url);
      return false;
    },
  );
}

/** OS 에 넘긴다(다른 앱 · 스토어). 열었으면 true */
async function openWithOs(url: string) {
  return Linking.openURL(url).then(
    () => true,
    () => false,
  );
}

/** 앱(`appScheme`)이 깔려 있을 때만 OS 에 넘긴다. 열었으면 true — 물어볼 수 없으면(스킴 미등록 등) 없는 것으로 본다 */
async function openIfInstalled(url: string, appScheme: string) {
  const installed = await Linking.canOpenURL(appScheme).catch(() => false);
  return installed ? openWithOs(url) : false;
}

/**
 * Android 액션 intent 를 연다(카카오 JS SDK 의 카카오톡 로그인). 열었으면 true — 받을 앱이 없으면 실패한다.
 * RN 의 `Linking.sendIntent` 는 실행 방식(`launchFlags`)을 넘기지 못해 카카오톡의 원래 작업 위에 열리고, 승인 뒤 채팅방이 남았다(결정 기록 0024).
 */
async function openActionIntent(
  action: string,
  extras: IntentExtra[],
  launchFlags: number,
) {
  if (Platform.OS !== 'android') return false;
  const extra = Object.fromEntries(
    extras.map(({ key, value }) => [key, value]),
  );
  return IntentLauncher.startActivityAsync(action, {
    extra,
    flags: launchFlags,
  }).then(
    () => true,
    () => false,
  );
}

/** 해 볼 일 하나를 한다. 열었으면 true */
function openStep(step: OpenStep, loadInWebView: (url: string) => void) {
  switch (step.via) {
    case 'os':
      return openWithOs(step.url);
    case 'browser':
      return openInBrowser(step.url);
    case 'installed':
      return openIfInstalled(step.url, step.appScheme);
    case 'intent':
      return openActionIntent(step.action, step.extras, step.launchFlags);
    case 'webview':
      loadInWebView(step.url);
      return Promise.resolve(true);
  }
}

/** 다른 앱 주소를 연다 — 해 볼 차례(`toOtherAppSteps`)대로, 앞의 것이 열리면 멈춘다. 하나도 못 열면 false */
async function openInOtherApp(
  url: string,
  loadInWebView: (url: string) => void,
) {
  for (const step of toOtherAppSteps(url)) {
    // 차례대로 하나씩 해 봐야 한다 — 앞이 열렸으면 뒤를 열지 않는다
    if (await openStep(step, loadInWebView)) return true;
  }
  console.warn('다른 앱 주소를 열지 못했습니다', url);
  return false;
}

/** 웹 화면 배경색 — 셸이 비운 위 안전 영역이 웹과 이어져 보이게 같은 색으로 둔다 */
const WEB_BACKGROUND_COLOR = '#fff';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: WEB_BACKGROUND_COLOR,
  },
  web: {
    flex: 1,
  },
});
