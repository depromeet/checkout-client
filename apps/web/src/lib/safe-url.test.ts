// 잡으려는 실패: 저장한 링크 · 썸네일 주소로 `javascript:` · `data:` 같은 스킴이 화면에 그대로 들어가는 것(C-53)
import { describe, expect, it } from 'vitest';

import { isSafeUrl } from '@/lib/safe-url';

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
    'ftp://example.com/thumbnail.png',
    '',
    'thumbnail.png',
  ])('%s 는 막는다', (url) => {
    expect(isSafeUrl(url)).toBe(false);
  });
});
