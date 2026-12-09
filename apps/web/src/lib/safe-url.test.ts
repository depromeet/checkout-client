// 잡으려는 실패: 저장한 링크 · 썸네일 주소로 `javascript:` · `data:` 같은 스킴이 화면에 그대로 들어가는 것(C-53),
// 브라우저가 다른 사이트로 읽는 주소(`/\example.com` 등)가 우리 사이트 경로로 통과하는 것
import { describe, expect, it } from 'vitest';

import { isSafeUrl, toSafeExternalUrl } from '@/lib/safe-url';

describe('isSafeUrl', () => {
  it.each([
    'https://example.com/thumbnail.png',
    'http://example.com/thumbnail.png',
    '/thumbnail.png',
  ])('%s 는 쓸 수 있다', (url) => {
    expect(isSafeUrl(url)).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    '//example.com/thumbnail.png',
    '/\\example.com/thumbnail.png',
    '/\t/example.com/thumbnail.png',
    '/\n/example.com/thumbnail.png',
    'ftp://example.com/thumbnail.png',
    '',
    'thumbnail.png',
  ])('%s 는 막는다', (url) => {
    expect(isSafeUrl(url)).toBe(false);
  });
});

describe('toSafeExternalUrl', () => {
  it('주소를 정규화하고 원문 쿼리를 유지한다', () => {
    expect(toSafeExternalUrl('HTTPS://Example.COM/watch?t=90')).toBe(
      'https://example.com/watch?t=90',
    );
  });

  it.each([
    '/relative',
    '//example.com',
    ' JAVASCRIPT:example',
    'data:text/plain,example',
    '주소 아님',
  ])('%s는 원문 주소로 쓰지 않는다', (url) => {
    expect(toSafeExternalUrl(url)).toBeNull();
  });
});
