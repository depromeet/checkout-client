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

/** 저장물 상세 (INSIGHT-05) — 화면은 상세 PR 에서 만든다 */
export function collectionItemRoute(itemId: number) {
  return `${ROUTES.collection}/items/${itemId}`;
}
