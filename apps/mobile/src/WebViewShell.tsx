import { useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';

import * as WebBrowser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type {
  ShouldStartLoadRequest,
  WebViewNavigation,
  WebViewOpenWindowEvent,
} from 'react-native-webview/lib/WebViewTypes';

import { WEB_URL } from './config';
import {
  isIntentUrl,
  type NavigationTarget,
  parseIntentUrl,
  toNavigationTarget,
} from './navigation-policy';

// react-native-webview 14.0.1 의 타입은 추가 속성 제네릭 기본값이 `undefined` 라 속성 타입이 never 가 된다 — 빈 객체로 정한다
type ShellWebView = WebView<object>;

/**
 * 앱 화면 전체 — 웹(`apps/web`)을 웹뷰 하나로 띄운다. 화면 · 탭 · 세션은 웹이 맡는다(결정 기록 0011).
 * 셸이 하는 일은 넷: 웹뷰 밖으로 나갈 주소를 바깥으로 넘기기, Android 뒤로 가기를 웹 기록으로 돌리기, 위 안전 영역 비우기, 죽은 웹뷰 되살리기.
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

  function handleNavigationStateChange(navigation: WebViewNavigation) {
    setCanGoBack(navigation.canGoBack);
  }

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

  // 웹뷰가 주소를 열기 전마다 불린다. Android 는 첫 주소(WEB_URL)에는 부르지 않는다(react-native-webview 문서)
  function handleShouldStartLoad(request: ShouldStartLoadRequest) {
    const target = toNavigationTarget(request, WEB_URL.origin);
    if (target === 'webview') return true;
    openOutside(request.url, target);
    return false;
  }

  // 새 창으로 열려는 링크(`target="_blank"` — 원문 보기 · 관련 저장물 · 고객센터 폼)
  function handleOpenWindow(event: WebViewOpenWindowEvent) {
    const url = event.nativeEvent.targetUrl;
    const target = toNavigationTarget({ url }, WEB_URL.origin);
    if (target !== 'webview') {
      openOutside(url, target);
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
        // 모든 스킴을 셸의 판정(handleShouldStartLoad)으로 받는다 — 기본값(http · https)이면 다른 앱 주소를 OS 가 먼저 가져간다
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={handleShouldStartLoad}
        onOpenWindow={handleOpenWindow}
        onNavigationStateChange={handleNavigationStateChange}
        onContentProcessDidTerminate={handleContentProcessDidTerminate}
        onRenderProcessGone={handleRenderProcessGone}
        webviewDebuggingEnabled={__DEV__}
      />
    </View>
  );
}

function openOutside(
  url: string,
  target: Exclude<NavigationTarget, 'webview'>,
) {
  if (target === 'block') return;
  if (target === 'browser') {
    void openInBrowser(url);
    return;
  }
  void openInOtherApp(url);
}

/** 인앱 브라우저로 연다 — 이미 하나가 열려 있으면 실패하므로 그 실패를 받아 둔다 */
async function openInBrowser(url: string) {
  await WebBrowser.openBrowserAsync(url).catch(() => {
    console.warn('인앱 브라우저를 열지 못했습니다', url);
  });
}

/**
 * 다른 앱 주소를 연다. Android 의 `intent://` 는 앱 주소로 풀어 열고,
 * 앱이 없으면 대체 웹 주소 → 스토어 순으로 연다(크롬이 intent 주소를 다루는 순서).
 */
async function openInOtherApp(url: string) {
  if (!isIntentUrl(url)) {
    await Linking.openURL(url).catch(() => {
      console.warn('다른 앱 주소를 열지 못했습니다', url);
    });
    return;
  }
  const { appUrl, fallbackUrl, packageName } = parseIntentUrl(url);
  if (appUrl !== null) {
    const opened = await Linking.openURL(appUrl).then(
      () => true,
      () => false,
    );
    if (opened) return;
  }
  if (fallbackUrl !== null) {
    await openInBrowser(fallbackUrl);
    return;
  }
  if (packageName !== null) {
    await Linking.openURL(`market://details?id=${packageName}`).catch(() => {
      console.warn('스토어를 열지 못했습니다', packageName);
    });
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
