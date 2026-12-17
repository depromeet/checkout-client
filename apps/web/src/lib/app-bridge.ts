import type { WebToAppMessage } from '@checkout/shared';

/**
 * 앱 셸에 메시지를 보낸다(결정 기록 0020). 앱 웹뷰가 아니면(브라우저) 아무것도 하지 않는다.
 * `window.ReactNativeWebView` 는 셸의 웹뷰가 페이지에 넣는 값이라 모양을 믿지 않고 확인한다.
 */
export function sendToApp(message: WebToAppMessage) {
  const webView: unknown = Reflect.get(window, 'ReactNativeWebView');
  if (typeof webView !== 'object' || webView === null) return;
  const postMessage: unknown = Reflect.get(webView, 'postMessage');
  if (typeof postMessage !== 'function') return;
  Reflect.apply(postMessage, webView, [JSON.stringify(message)]);
}
