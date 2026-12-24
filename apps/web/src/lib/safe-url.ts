/**
 * 사용자가 넣은 · 서버가 받아 온 주소를 링크 · 이미지로 쓰기 전에 거르는 한 곳(장부 C-53).
 * `http:` · `https:` 와 우리 사이트 안 경로(`/…`)만 통과시키고 `javascript:` · `data:` 같은 나머지 스킴은 막는다.
 */
const ALLOWED_PROTOCOLS = ['http:', 'https:'];

/** 링크로 보는 길이 상한 — 스펙 I-1 `ITEM_URL_TOO_LONG` */
export const URL_MAX_LENGTH = 2_048;

/**
 * 경로를 읽을 때 붙이는 가짜 기준 주소. 브라우저는 `/\example.com` · `/<탭>/example.com` 을 `//example.com` 으로 읽어
 * 다른 사이트가 된다 — 글자로 따지지 않고 브라우저와 같은 규칙(`new URL`)으로 읽은 뒤 출처가 그대로인지 본다.
 */
const SAME_SITE_BASE = 'https://same-site.invalid';

export function isSafeUrl(url: string) {
  if (url.startsWith('/')) {
    const resolved = parseUrl(url, SAME_SITE_BASE);
    return resolved !== null && resolved.origin === SAME_SITE_BASE;
  }
  return parseExternalUrl(url) !== null;
}

/** 원문 열기에 쓸 HTTP(S) 절대 주소만 정규화한다. */
export function toSafeExternalUrl(url: string) {
  const absolute = parseExternalUrl(url);
  return absolute === null ? null : absolute.href;
}

function parseExternalUrl(url: string) {
  const absolute = parseUrl(url);
  return absolute !== null && ALLOWED_PROTOCOLS.includes(absolute.protocol)
    ? absolute
    : null;
}

/** 주소로 읽을 수 없으면 `null` — `URL.canParse` 는 iOS 17 아래 웹뷰에 없어 `new URL` 로 잰다 */
function parseUrl(url: string, base?: string) {
  try {
    return new URL(url, base);
  } catch {
    return null;
  }
}
