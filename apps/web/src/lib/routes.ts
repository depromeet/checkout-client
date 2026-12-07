/** 화면 경로는 여기서만 꺼낸다 (C-11) */
export const ROUTES = {
  // 첫 화면 — 챗봇으로 보낸다. 로그인 뒤 돌아갈 곳이 없거나 안전하지 않을 때도 여기로
  home: '/',
  chat: '/chat',
  collection: '/collection',
  collectionAll: '/collection/all',
  collectionUnconfirmed: '/collection/unconfirmed',
  collectionBookmarked: '/collection/bookmarked',
  import: '/import',
  login: '/login',
  // 첫 로그인 뒤 가입 동의 — 스플래시 · 온보딩은 시안이 비어 경로를 두지 않는다
  signupConsent: '/signup/consent',
  mypage: '/mypage',
  mypageAccount: '/mypage/account',
  mypagePrivacy: '/mypage/privacy',
  mypageWithdraw: '/mypage/withdraw',
  // 약관 화면 — 마이페이지와 가입 동의(#11)가 같이 연다
  terms: '/terms',
  privacyPolicy: '/privacy-policy',
  aiConsent: '/ai-consent',
} as const;

const COLLECTION_ITEM_SOURCES = {
  dashboard: { backHref: ROUTES.collection, entryPath: 'DASHBOARD' },
  all: { backHref: ROUTES.collectionAll, entryPath: 'COLLECTION' },
  unconfirmed: {
    backHref: ROUTES.collectionUnconfirmed,
    entryPath: 'COLLECTION',
  },
  bookmarked: {
    backHref: ROUTES.collectionBookmarked,
    entryPath: 'COLLECTION',
  },
  import: { backHref: ROUTES.import, entryPath: 'IMPORT_DETAIL' },
} as const;

export type CollectionItemSource = keyof typeof COLLECTION_ITEM_SOURCES;

export function collectionItemRoute(
  itemId: number,
  source?: CollectionItemSource,
) {
  const path = `${ROUTES.collection}/items/${itemId}`;
  return source === undefined ? path : `${path}?from=${source}`;
}

/** 주소의 진입 값은 등록된 화면으로만 돌아갈 수 있게 확인한다 */
export function collectionItemNavigation(
  source: string | string[] | undefined,
) {
  const match = Object.entries(COLLECTION_ITEM_SOURCES).find(
    ([key]) => key === source,
  );
  return match === undefined ? COLLECTION_ITEM_SOURCES.all : match[1];
}
