import { APP_SCHEME } from '@/lib/app-variant';

// 공유 시트에서 앱으로 열 수 있는 웹 경로 — apps/web/src/lib/routes.ts · DuplicateDialog 와 맞춘다.
// 첫 화면도 '/' 로 넘긴다. 빈 경로는 expo-share-extension 6.0.0-beta 의 Swift 쪽에서 크래시가 난다.
/** 이 빌드의 앱 주소 규칙 — dev 앱은 `checkoutapp-dev://`, 운영 앱은 `checkoutapp://`(`app-variant.ts`) */
export const APP_LINK_PREFIX = `${APP_SCHEME}://`;

/**
 * 공유 시트에서 온 로그인 화면에 붙이는 표시 — 웹이 온보딩을 건너뛴다(PRD COMMON-08).
 * 이름은 `apps/web/src/lib/routes.ts` 의 `LOGIN_FROM_PARAM` · `LOGIN_FROM_SHARE` 와 맞춘다.
 */
const LOGIN_FROM_SHARE_QUERY = '?from=share';

export const SHARE_ROUTES = {
  home: '/',
  login: '/login',
  collectionAll: '/collection/all',
  item: (itemId: number) => `/collection/items/${itemId}?from=duplicate`,
} as const;

/** 다른 앱도 이 스킴을 호출할 수 있다. 시트에서 쓰는 세 경로만 받아 앱이 정한 웹 주소 안에서 연다. */
export function sharePathFromUrl(url: string | null): string | null {
  if (url === null || !url.startsWith(APP_LINK_PREFIX)) return null;
  const path = url.slice(APP_LINK_PREFIX.length);
  if (path === SHARE_ROUTES.login) return path + LOGIN_FROM_SHARE_QUERY;
  if (path === SHARE_ROUTES.collectionAll) return path;
  if (/^\/collection\/items\/[1-9]\d*\?from=duplicate$/.test(path)) return path;
  return null;
}
