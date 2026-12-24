/**
 * 웹 로그인의 리프레시 토큰 쿠키 — 웹의 인증 라우트가 심고(결정 기록 0011), 앱 셸이 웹뷰에서 읽어 앱 전용 세션을 받는다(0025).
 * 스토어에 나간 옛 앱도 이 이름 · 경로로 읽는다. 바꾸면 그 앱의 공유 시트가 앱을 열라는 안내만 보이게 되므로 옛 앱이 남아 있는 동안 바꾸지 않는다.
 */
export const WEB_REFRESH_COOKIE = {
  name: 'checkout_refresh',
  /** 웹 인증 라우트가 모인 곳(웹 `AUTH_BASE_PATH`) */
  path: '/auth',
} as const;
