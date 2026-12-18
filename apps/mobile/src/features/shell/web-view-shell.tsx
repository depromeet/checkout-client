import { useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';

import * as WebBrowser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type {
  ShouldStartLoadRequest,
  WebViewMessageEvent,
  WebViewOpenWindowEvent,
} from 'react-native-webview/lib/WebViewTypes';

import {
  type BridgeHandlers,
  handleWebMessage,
  type NavigationTarget,
  type OpenStep,
  toNavigationTarget,
  toOtherAppSteps,
} from '@/features/shell/utils';
import { APP_USER_AGENT, WEB_URL } from '@/lib/config';

// react-native-webview 14.0.1 의 타입은 추가 속성 제네릭 기본값이 `undefined` 라 속성 타입이 never 가 된다 — 빈 객체로 정한다
type ShellWebView = WebView<object>;

/**
 * 앱 화면 전체 — 웹(`apps/web`)을 웹뷰 하나로 띄운다. 화면 · 탭 · 세션은 웹이 맡는다(결정 기록 0011).
 * 셸이 하는 일은 다섯: 웹뷰 밖으로 나갈 주소를 바깥으로 넘기기, Android 뒤로 가기를 웹 기록으로 돌리기, 위 안전 영역 비우기, 죽은 웹뷰 되살리기,
 * 웹이 보낸 메시지 받기(결정 기록 0020). 사용자 에이전트에 앱 표시를 덧붙여 웹이 앱 안인지 알게 한다(0021).
 * 위 안전 영역(상태 표시줄 · 노치)은 웹이 비우지 않아서, 셸이 웹뷰를 그 아래부터 둔다. Android 웹뷰는 그래도 웹에 위 안전 영역을 상태 표시줄 높이로 주므로
 * 웹은 `env(safe-area-inset-top)` 을 쓰지 않는다(결정 기록 0019).
 * 아래 안전 영역(홈 바)은 웹이 `env(safe-area-inset-bottom)` 으로 하단 탭 · CTA 에서 비우므로 웹뷰를 끝까지 깐다.
 */
export function WebViewShell() {
  const webViewRef = useRef<ShellWebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  // Android 에서 웹뷰를 새로 만들 때 바꾼다 — 렌더 프로세스가 죽은 웹뷰는 다시 쓸 수 없다
  const [webViewKey, setWebViewKey] = useState(0);
  const insets = useSafeAreaInsets();

  // Android 하드웨어 뒤로 가기 — 웹 기록이 있으면 뒤로 가고(웹의 열린 창 · 시트도 이 기록으로 닫힌다, #178), 없으면 기본 동작(앱 닫기)
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        const webView = webViewRef.current;
        if (!canGoBack || webView === null) return false;
        webView.goBack();
        return true;
      },
    );
    return () => subscription.remove();
  }, [canGoBack]);

  // 백그라운드에서 OS 가 웹뷰 프로세스를 정리하면 라이브러리는 이벤트만 보내 빈 화면이 남는다(react-native-webview 14.0.1, PR #319 리뷰)
  // iOS 는 같은 웹뷰를 다시 불러오면 되고, Android 는 죽은 웹뷰를 버리고 새로 만든다(첫 주소부터 다시 연다)
  function handleContentProcessDidTerminate() {
    const webView = webViewRef.current;
    if (webView === null) return;
    webView.reload();
  }

  function handleRenderProcessGone() {
    setCanGoBack(false);
    setWebViewKey((key) => key + 1);
  }

  // 웹 → 앱 메시지 — 우리 웹이 보낸 것만 처리한다. `onMessage` 가 있어야 웹뷰가 페이지에 `window.ReactNativeWebView` 를 넣는다
  function handleMessage(event: WebViewMessageEvent) {
    handleWebMessage(event.nativeEvent, WEB_URL.origin, BRIDGE_HANDLERS);
  }

  // 웹뷰가 주소를 열기 전마다 불린다. Android 는 첫 주소(WEB_URL)에는 부르지 않는다(react-native-webview 문서)
  function handleShouldStartLoad(request: ShouldStartLoadRequest) {
    const target = toNavigationTarget(request, WEB_URL.origin);
    if (target === 'webview') return true;
    OPEN_OUTSIDE[target](request.url);
    return false;
  }

  // 새 창으로 열려는 링크(`target="_blank"` — 원문 보기 · 관련 저장물 · 고객센터 폼)
  function handleOpenWindow(event: WebViewOpenWindowEvent) {
    const url = event.nativeEvent.targetUrl;
    const target = toNavigationTarget({ url }, WEB_URL.origin);
    if (target !== 'webview') {
      OPEN_OUTSIDE[target](url);
      return;
    }
    // 우리 웹을 새 창으로 열려는 경우 — 창을 늘리지 않고 지금 웹뷰에서 연다
    const webView = webViewRef.current;
    if (webView === null) return;
    webView.injectJavaScript(
      `window.location.assign(${JSON.stringify(url)}); true;`,
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <WebView<object>
        key={webViewKey}
        ref={webViewRef}
        source={{ uri: WEB_URL.href }}
        applicationNameForUserAgent={APP_USER_AGENT}
        // 모든 스킴을 셸의 판정(handleShouldStartLoad)으로 받는다 — 기본값(http · https)이면 다른 앱 주소를 OS 가 먼저 가져간다
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={handleShouldStartLoad}
        onOpenWindow={handleOpenWindow}
        onMessage={handleMessage}
        onNavigationStateChange={(navigation) =>
          setCanGoBack(navigation.canGoBack)
        }
        onContentProcessDidTerminate={handleContentProcessDidTerminate}
        onRenderProcessGone={handleRenderProcessGone}
        webviewDebuggingEnabled={__DEV__}
      />
    </View>
  );
}

/**
 * 웹 → 앱 메시지마다 셸이 할 일. 지금 셸은 따로 든 세션이 없어 할 일이 없다 —
 * 공유 저장의 앱 세션(#326)이 생기면 로그아웃 · 탈퇴 때 여기서 그 세션을 끊는다.
 */
const BRIDGE_HANDLERS: BridgeHandlers = {
  LOGOUT: () => undefined,
  WITHDRAW: () => undefined,
};

// 바깥으로 여는 일이 실패해도 사용자에게 알리지 않는다(장부 C-25) — 셸은 화면 · 문구를 만들지 않고(앱 규칙),
// 웹에 넘겨 띄울 안내 문구가 PRD · 시안에 아직 없다. 문구가 정해지면 웹에 알려 웹이 띄운다. 그때까지는 개발 로그로만 남긴다

/** 인앱 브라우저로 연다. 열었으면 true — 이미 하나가 열려 있으면 실패한다 */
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

const OPEN_STEP: Record<OpenStep['via'], (url: string) => Promise<boolean>> = {
  os: openWithOs,
  browser: openInBrowser,
};

/** 다른 앱 주소를 연다 — 해 볼 차례(`toOtherAppSteps`)대로, 앞의 것이 열리면 멈춘다 */
async function openInOtherApp(url: string) {
  for (const step of toOtherAppSteps(url)) {
    // 차례대로 하나씩 해 봐야 한다 — 앞이 열렸으면 뒤를 열지 않는다
    if (await OPEN_STEP[step.via](step.url)) return;
  }
  console.warn('다른 앱 주소를 열지 못했습니다', url);
}

/** 웹뷰 밖으로 나갈 주소를 판정대로 연다 */
const OPEN_OUTSIDE: Record<
  Exclude<NavigationTarget, 'webview'>,
  (url: string) => void
> = {
  block: () => undefined,
  browser: (url) => void openInBrowser(url),
  os: (url) => void openInOtherApp(url),
};

/** 웹 화면 배경색 — 셸이 비운 위 안전 영역이 웹과 이어져 보이게 같은 색으로 둔다 */
const WEB_BACKGROUND_COLOR = '#fff';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: WEB_BACKGROUND_COLOR,
  },
});
