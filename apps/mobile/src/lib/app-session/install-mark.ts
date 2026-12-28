import { Platform } from 'react-native';

import { File, Paths } from 'expo-file-system';

import { APP_GROUP } from '@/lib/app-variant';

// 설치 표시 — 지금 깔린 앱이 앱 세션을 저장한 적이 있다는 것을 App Group 저장소의 빈 파일로 남긴다(결정 기록 0025).
// iOS 키체인은 앱을 지워도 남고, App Group 저장소는 앱과 함께 지워진다. 그래서 표시가 없으면 키체인의 세션은 앱을 지우기 전 것이다.
// 앱과 공유 확장이 같이 보는 저장소라, 앱이 남긴 표시를 다른 프로세스인 확장도 본다.
// 안드로이드는 앱을 지우면 세션도 지워져 표시가 필요 없다.

/** 시스템이 비우는 `Library/Caches` 가 아니라 저장소 맨 위에 둔다 — 저절로 지워지면 멀쩡한 세션을 못 쓴다 */
const MARK_FILE_NAME = 'app-session-saved';

/** App Group 저장소를 열 수 없으면(서명에 App Group 이 빠진 빌드) null */
function findMark(): File | null {
  const container = Paths.appleSharedContainers[APP_GROUP];
  return container === undefined ? null : new File(container, MARK_FILE_NAME);
}

/** 지금 깔린 앱이 앱 세션을 저장한 적이 있나 */
export function hasInstallMark(): boolean {
  if (Platform.OS !== 'ios') return true;
  const mark = findMark();
  return mark !== null && mark.exists;
}

/** 표시를 남긴다. 이미 있으면 그대로 둔다 */
export function leaveInstallMark(): void {
  if (Platform.OS !== 'ios') return;
  const mark = findMark();
  if (mark === null) {
    throw new Error(`App Group 저장소를 열지 못했습니다 — ${APP_GROUP}`);
  }
  if (!mark.exists) mark.create();
}
