/**
 * 사용자가 넣은 · 서버가 받아 온 주소를 링크 · 이미지로 쓰기 전에 거르는 한 곳(장부 C-53).
 * `http:` · `https:` 와 우리 사이트 안 경로(`/…`)만 통과시키고 `javascript:` · `data:` 같은 나머지 스킴은 막는다.
 */
const ALLOWED_PROTOCOLS = ['http:', 'https:'];

export function isSafeUrl(url: string) {
  // `//example.com` 은 다른 사이트를 가리키는 주소라 경로로 보지 않는다
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  return ALLOWED_PROTOCOLS.includes(protocolOf(url));
}

/** 주소로 읽을 수 없으면 빈 문자열 — `URL.canParse` 는 iOS 17 아래 웹뷰에 없어 `new URL` 로 잰다 */
function protocolOf(url: string) {
  try {
    return new URL(url).protocol;
  } catch {
    return '';
  }
}
