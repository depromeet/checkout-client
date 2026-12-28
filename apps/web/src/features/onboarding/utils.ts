import { isAppVersionAtLeast, readAppVersion } from '@checkout/shared';

/** 공유하기로 담을 수 있는 가장 낮은 앱 버전 — 그 전 앱은 공유 목록에 CheckOut 이 없어 저장 방법 안내가 맞지 않는다 */
const SHARE_SHEET_MIN_APP_VERSION = '1.1.0';

export function canSaveByShare(userAgent: string): boolean {
  const appVersion = readAppVersion(userAgent);
  return (
    appVersion !== null &&
    isAppVersionAtLeast(appVersion, SHARE_SHEET_MIN_APP_VERSION)
  );
}
