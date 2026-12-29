import { Platform } from 'react-native';

import { requireOptionalNativeModule } from 'expo';

interface WebViewCookiesModule {
  get(url: string, name: string): Promise<string | null>;
  /** Android 에만 있다 */
  flush(): Promise<void>;
}

/** 로컬 모듈 `modules/webview-cookies` — 네이티브 모듈이 없는 곳(Expo Go)에서는 null 이다 */
const nativeModule =
  requireOptionalNativeModule<WebViewCookiesModule>('WebViewCookies');

/**
 * 웹뷰에 든 쿠키 값 하나 — 없으면 null. 모듈이 없는 곳(Expo Go)에서도 null 이다.
 * 스크립트가 못 읽는 httpOnly 쿠키도 읽힌다. 로그인 토큰이 들었을 수 있어 값을 로그에 남기지 않고, 읽은 자리에서 쓰고 버린다.
 */
export async function readWebViewCookie(
  url: string,
  name: string,
): Promise<string | null> {
  if (nativeModule === null) return null;
  const value: unknown = await nativeModule.get(url, name);
  if (typeof value !== 'string' || value === '') return null;
  // Next 는 쿠키 값을 URL 인코딩해 심는다(`response.cookies.set`)
  return decodeURIComponent(value);
}

/**
 * 웹뷰 쿠키를 디스크에 바로 쓴다(#337). Android 에서만 한다 —
 * iOS 는 앱이 죽어도 재발급한 쿠키가 남아(12/20 iOS 26.5 시뮬레이터, 종료 · kill -9 모두 37초 뒤 재발급 200) 붙이지 않는다.
 * 실패해도 알리지 않는다 — 웹뷰가 스스로 쓸 때까지 늦어질 뿐이고 셸은 화면 · 문구를 만들지 않는다(앱 규칙). 개발 로그로만 남긴다
 */
export function flushWebViewCookies() {
  if (nativeModule === null || Platform.OS !== 'android') return;
  nativeModule.flush().catch((error: unknown) => {
    console.warn('웹뷰 쿠키를 디스크에 쓰지 못했습니다', error);
  });
}
