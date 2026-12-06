// 액세스 토큰은 localStorage 에 둔다 — 새로고침 · 웹뷰 재시작마다 재발급하지 않게(결정 기록 0011).
// 사생활 보호 모드 · 저장소 차단에서는 읽기 · 쓰기가 예외를 던진다. 그때는 토큰이 없는 것으로 보고,
// 요청이 401 을 받으면 리프레시 쿠키로 다시 받는다.
const ACCESS_TOKEN_KEY = 'checkout.accessToken';

export function getAccessToken(): string | null {
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAccessToken(token: string) {
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } catch {
    // 저장하지 못해도 이번 요청은 받은 토큰으로 다시 보낸다 — 다음 요청이 401 이면 또 재발급한다
  }
}

export function clearAccessToken() {
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    // 지울 저장소가 없으면 남은 토큰도 없다
  }
}
