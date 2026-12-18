import { BackHandler, Linking } from 'react-native';

// 안드로이드 공유 시트(ShareActivity)의 닫기 · 앱 열기 — iOS 는 share-host.ts.
// expo-share-extension 은 iOS 전용이라 안드로이드에서 불러오면 네이티브 모듈이 없어 죽는다.

/** app.json `scheme` 과 같게 둔다 */
const APP_SCHEME = 'checkoutapp';

/** 공유 시트를 닫고 공유한 앱으로 돌아간다 — ShareActivity 가 기본 뒤로 가기를 finish() 로 받는다 */
export function close() {
  BackHandler.exitApp();
}

/**
 * CheckOut 앱(MainActivity)을 앞으로 띄운다. iOS 처럼 스킴 뒤에 경로를 붙인다.
 * 시트는 앱에 가려지는 순간 시스템이 끝낸다(ShareActivity `noHistory`). 여기서 `close()` 를 부르면
 * 뒤로 가기가 이미 앞에 온 앱 쪽으로 가서 시트는 남고 앱이 뒤로 갈 수 있다(12/18 에뮬레이터).
 */
export function openHostApp(path: string) {
  void Linking.openURL(`${APP_SCHEME}://${path}`);
}
