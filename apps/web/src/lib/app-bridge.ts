import {
  APP_TO_WEB_RECEIVER,
  type AppToWebMessage,
  parseAppToWebMessage,
  type WebToAppMessage,
} from '@checkout/shared';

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

/** 받은 앱 → 웹 메시지를 화면에 나눠 주는 문서 이벤트 이름 — 받는 쪽은 하나(`window.CheckOutBridge`)라 듣는 곳이 여럿이어도 되게 이벤트로 퍼뜨린다 */
const APP_MESSAGE_EVENT = 'checkout:app-message';

/**
 * 앱 셸이 보내는 메시지를 듣는다(결정 기록 0020). 처음 부를 때 `window.CheckOutBridge.receive` 를 둔다 — 셸은 이것이 있을 때만 부른다.
 * 받은 문자열은 스키마로 검사해 통과한 것만 넘긴다. 돌려준 함수로 그만 듣는다. 브라우저에서는 메시지가 오지 않을 뿐 그대로 돈다.
 */
export function subscribeAppMessages(
  onMessage: (message: AppToWebMessage) => void,
): () => void {
  if (!Reflect.has(window, APP_TO_WEB_RECEIVER)) {
    Reflect.set(window, APP_TO_WEB_RECEIVER, {
      receive: (data: unknown) => {
        if (typeof data !== 'string') return;
        const message = parseAppToWebMessage(data);
        if (message === null) return;
        window.dispatchEvent(
          new CustomEvent(APP_MESSAGE_EVENT, { detail: message }),
        );
      },
    });
  }
  const handleMessage = (event: Event) => {
    if (!(event instanceof CustomEvent)) return;
    const message = parseAppToWebMessage(JSON.stringify(event.detail));
    if (message !== null) onMessage(message);
  };
  window.addEventListener(APP_MESSAGE_EVENT, handleMessage);
  return () => window.removeEventListener(APP_MESSAGE_EVENT, handleMessage);
}
