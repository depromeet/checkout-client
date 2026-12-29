/**
 * 앱이 바로 부르는 서버 API 주소(예: `http://localhost:8080`) — `EXPO_PUBLIC_API_URL`(`.env.example`).
 * 네이티브는 CORS 가 없어 웹(Next rewrites)을 거치지 않는다. 뒤의 `/` 는 떼고 돌려준다(경로를 이어 붙인다).
 * 공유 시트와, 공유 시트가 쓸 세션을 받는 셸만 써서 처음 부를 때 읽는다 — 비어 있어도 앱은 뜨고 공유 저장만 안 된다.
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
