/** 화면 경로는 여기서만 꺼낸다 (C-11) */
export const ROUTES = {
  // 첫 화면 — 저장물이 있으면 채팅, 없으면 컬렉션으로 보낸다(`FirstScreenRedirect`). 로그인 뒤 돌아갈 곳이 없거나 안전하지 않을 때도 여기로
  home: '/',
  chat: '/chat',
  collection: '/collection',
  collectionAll: '/collection/all',
  collectionBookmarked: '/collection/bookmarked',
  // "확인이 필요한 정보" 목록 — 대시보드 배너에서 들어온다
  collectionAttention: '/collection/attention',
  // 한 번에 담는 중 · 결과 (IMPORT-08 · 09)
  collectionSaving: '/collection/saving',
  // 다른 앱에서 한 번에 가져오기 — 올린 파일에서 링크를 고르는 화면이고, 아래 화면을 회원만 보게 막는 데도 쓴다
  bulkImport: '/bulk-import',
  // 앱이 공유받은 카카오톡 파일로 링크를 찾는 화면 — 앱 셸이 연다(`apps/mobile/src/lib/share-routes.ts` 와 맞춘다)
  bulkImportKakaoTalk: '/bulk-import/kakaotalk',
  bulkImportKakaoTalkGuide: '/bulk-import/kakaotalk/guide',
  bulkImportBrowserGuide: '/bulk-import/browser/guide',
  bulkImportNotionGuide: '/bulk-import/notion/guide',
  login: '/login',
  // 첫 로그인 뒤 가입 동의. 앱의 온보딩은 따로 주소가 없다 — 로그인 화면 자리에 먼저 뜬다(`OnboardingGate`)
  signupConsent: '/signup/consent',
  // 다시 동의 화면에서 여는 회원탈퇴 — 동의가 남은 회원은 마이페이지 아래 탈퇴에 들어갈 수 없다
  signupWithdraw: '/signup/withdraw',
  mypage: '/mypage',
  mypageAccount: '/mypage/account',
  mypagePrivacy: '/mypage/privacy',
  mypageWithdraw: '/mypage/withdraw',
  // 약관 화면 — 마이페이지와 가입 동의(#11)가 같이 연다
  terms: '/terms',
  privacyPolicy: '/privacy-policy',
  // 바로 전 처리방침 — 처리방침 맨 아래에서 연다(#428)
  privacyPolicyPrevious: '/privacy-policy/previous',
  aiConsent: '/ai-consent',
} as const;

/** 로그인 화면에 들어온 곳 — 앱 셸이 공유 시트의 [CheckOut 열기]에 `?from=share` 를 붙인다(`apps/mobile/src/lib/share-routes.ts` 와 맞춘다) */
export const LOGIN_FROM_PARAM = 'from';
export const LOGIN_FROM_SHARE = 'share';

/** 카테고리 목록 — 전체 목록과 같은 화면에서 카테고리만 고른 것이다 (INSIGHT-04) */
export function collectionCategoryRoute(categoryCode: string) {
  return `${ROUTES.collectionAll}?category=${encodeURIComponent(categoryCode)}`;
}

/** 확인이 필요한 정보 목록에서 이번에 한 번에 담은 것만 볼 때의 담기 번호 */
export const ATTENTION_BATCH_PARAM = 'batch';

/** 이번에 한 번에 담은 것만 모은 "확인이 필요한 정보" — 담기 결과에서 들어간다 (IMPORT-08) */
export function batchAttentionRoute(batchId: number) {
  return `${ROUTES.collectionAttention}?${ATTENTION_BATCH_PARAM}=${batchId}`;
}

/** 저장물 상세에 들어온 화면 — 상세 주소의 `from` 값. 돌아갈 곳 · 조회 기록 값은 `features/collection/utils.ts`.
 * `import` 는 이미 설치된 앱의 공유 시트 [보러가기]만 연다 — 웹은 이 값으로 보내지 않는다 */
export type CollectionItemSource =
  | 'all'
  | 'category'
  | 'bookmarked'
  | 'attention'
  | 'import'
  | 'duplicate'
  | 'chat';

/** 저장물 상세 주소의 앞부분 — 뒤에 저장물 번호가 붙는다. 주소가 상세인지 볼 때도 이것으로 본다(`route-prefetch.ts`) */
export const COLLECTION_ITEM_PATH_PREFIX = `${ROUTES.collection}/items/`;

export function collectionItemRoute(
  itemId: number,
  source?: CollectionItemSource,
) {
  const path = `${COLLECTION_ITEM_PATH_PREFIX}${itemId}`;
  return source === undefined ? path : `${path}?from=${source}`;
}

/** 상세 주소에서 어느 답변에서 열었는지 — 조회 기록(S-11)에 함께 보낸다 */
export const CHAT_MESSAGE_PARAM = 'message';

/** 채팅 답변의 이미지에서 여는 상세 (CHAT-02) */
export function chatItemRoute(itemId: number, messageId: number) {
  return `${collectionItemRoute(itemId, 'chat')}&${CHAT_MESSAGE_PARAM}=${messageId}`;
}
