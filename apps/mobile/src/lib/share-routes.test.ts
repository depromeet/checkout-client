import { describe, expect, it } from 'vitest';

import { isSharedFileUrl, sharePathFromUrl } from '@/lib/share-routes';

describe('sharePathFromUrl', () => {
  it('로그인 화면에는 공유 시트에서 왔다는 표시를 붙인다 — 웹이 온보딩을 건너뛴다', () => {
    expect(sharePathFromUrl('checkoutapp:///login')).toBe('/login?from=share');
  });

  it.each(['/collection/all', '/collection/items/41?from=duplicate'])(
    '공유 시트가 여는 %s 경로를 그대로 전달한다',
    (path) => {
      expect(sharePathFromUrl(`checkoutapp://${path}`)).toBe(path);
    },
  );

  it('공유받은 파일은 로그인 화면을 거쳐 링크 찾기로 간다 — 로그인하지 않았어도 이어진다', () => {
    const url = 'checkoutapp:///bulk-import/kakaotalk';
    expect(sharePathFromUrl(url)).toBe(
      '/login?from=share&next=%2Fbulk-import%2Fkakaotalk',
    );
    expect(isSharedFileUrl(url)).toBe(true);
    expect(isSharedFileUrl('checkoutapp:///login')).toBe(false);
    expect(isSharedFileUrl(null)).toBe(false);
  });

  it.each([
    null,
    'checkoutapp:///bulk-import/kakaotalk?next=/',
    'checkoutapp:///',
    'checkoutapp://example.com/login',
    'https://example.com/collection/all',
    'checkoutapp:///import',
    'checkoutapp:////example.com',
    'checkoutapp:///login?next=https://example.com',
    'checkoutapp:///collection/items/abc?from=duplicate',
    'checkoutapp:///collection/items/41?from=duplicate&next=/',
  ])('시트가 지정하지 않은 주소(%s)는 열지 않는다', (url) => {
    expect(sharePathFromUrl(url)).toBeNull();
  });
});
