import { requireOptionalNativeModule } from 'expo';

interface WebViewCookiesModule {
  flush(): Promise<void>;
}

/**
 * 로컬 모듈 `modules/webview-cookies`(Android 전용) — 없는 곳(iOS · Expo Go)에서는 null 이다.
 * iOS 는 앱이 죽어도 재발급한 쿠키가 남아(12/20 iOS 26.5 시뮬레이터, 종료 · kill -9 모두 37초 뒤 재발급 200) 붙이지 않는다.
 */
const nativeModule =
  requireOptionalNativeModule<WebViewCookiesModule>('WebViewCookies');

/**
 * 웹뷰 쿠키를 디스크에 바로 쓴다(#337). 모듈이 없으면 아무것도 하지 않는다.
 * 실패해도 알리지 않는다 — 웹뷰가 스스로 쓸 때까지 늦어질 뿐이고 셸은 화면 · 문구를 만들지 않는다(앱 규칙). 개발 로그로만 남긴다
 */
export function flushWebViewCookies() {
  if (nativeModule === null) return;
  nativeModule.flush().catch((error: unknown) => {
    console.warn('웹뷰 쿠키를 디스크에 쓰지 못했습니다', error);
  });
}
