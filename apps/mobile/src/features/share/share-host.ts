// 공유 시트를 띄운 쪽에 닫기 · 앱 열기를 부탁한다 — iOS 는 공유 확장(expo-share-extension), 안드로이드는 share-host.android.ts.
import { close as closeExtension } from 'expo-share-extension';

import { settleReissue } from '@/lib/app-session/app-session';

export { openHostApp } from 'expo-share-extension';

/** 공유 확장을 끝낸다. 재발급 중이면 새 토큰을 키체인에 쓴 뒤에 끝낸다 — 요청 시간 제한(10초)보다 오래 기다리지 않는다 */
export function close() {
  void settleReissue().then(closeExtension);
}
