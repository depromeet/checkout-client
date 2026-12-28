import { describe, expect, it } from 'vitest';

import { sharePathFromUrl } from '@/lib/share-routes';

describe('sharePathFromUrl', () => {
  it('로그인 화면에는 공유 시트에서 왔다는 표시를 붙인다 — 웹이 온보딩을 건너뛴다', () => {
    expect(sharePathFromUrl('checkoutapp:///login')).toBe('/login?from=share');
  });

  it.each(['/import', '/collection/items/41?from=import'])(
    '공유 시트가 여는 %s 경로를 그대로 전달한다',
    (path) => {
      expect(sharePathFromUrl(`checkoutapp://${path}`)).toBe(path);
    },
  );

  it.each([
    null,
    'checkoutapp:///',
    'checkoutapp://example.com/login',
    'https://example.com/import',
    'checkoutapp:////example.com',
    'checkoutapp:///login?next=https://example.com',
    'checkoutapp:///collection/items/abc?from=import',
    'checkoutapp:///collection/items/41?from=import&next=/',
  ])('시트가 지정하지 않은 주소(%s)는 열지 않는다', (url) => {
    expect(sharePathFromUrl(url)).toBeNull();
  });
});
