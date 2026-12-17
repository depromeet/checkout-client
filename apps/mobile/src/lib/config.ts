/**
 * 셸이 여는 웹 주소 — 빌드마다 `EXPO_PUBLIC_WEB_URL` 로 정한다(`.env.example`).
 * `EXPO_PUBLIC_` 값은 번들에 그대로 들어가므로 비밀이 아니어야 한다. Expo 는 `process.env.EXPO_PUBLIC_…` 을
 * 글자 그대로 쓴 곳만 값으로 바꿔 넣어, 구조 분해 · 변수 키로 읽지 않는다.
 * 비어 있으면 앱을 띄우지 않는다 — 다른 환경(운영 앱이 dev 웹 등)을 조용히 여는 것보다 낫다.
 */
function readWebUrl(): URL {
  const value = process.env.EXPO_PUBLIC_WEB_URL;
  if (value === undefined || value === '') {
    throw new Error(
      'EXPO_PUBLIC_WEB_URL 이 비어 있습니다 — apps/mobile/.env.example 을 복사해 .env.local 을 만드세요.',
    );
  }
  return new URL(value);
}

export const WEB_URL = readWebUrl();

/**
 * 공유 확장이 바로 부르는 서버 API 주소(예: `http://localhost:8080`) — `EXPO_PUBLIC_API_URL`(`.env.example`).
 * 네이티브는 CORS 가 없어 웹(Next rewrites)을 거치지 않는다. 뒤의 `/` 는 떼고 돌려준다(경로를 이어 붙인다).
 * 셸(웹뷰)은 쓰지 않는 값이라 처음 부를 때 읽는다 — 비어 있어도 앱은 뜨고 확장의 요청만 실패한다.
 */
export function getApiUrl(): string {
  const value = process.env.EXPO_PUBLIC_API_URL;
  if (value === undefined || value === '') {
    throw new Error(
      'EXPO_PUBLIC_API_URL 이 비어 있습니다 — apps/mobile/.env.example 을 보고 .env.local 에 넣으세요.',
    );
  }
  return new URL(value).href.replace(/\/+$/, '');
}
