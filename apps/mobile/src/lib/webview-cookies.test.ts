// 잡으려는 실패:
// - 로그아웃해 비운 쿠키(빈 값)를 토큰으로 보낸다 · 인코딩된 값을 그대로 보낸다
// - iOS 에는 없는 `flush` 를 불러, 앱이 뒤로 갈 때마다 오류가 난다
// - 네이티브 모듈이 없는 Expo Go 에서 셸이 죽는다
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { platform, native } = vi.hoisted(() => ({
  platform: { OS: 'ios' },
  native: {
    module: null as null | {
      get: (url: string, name: string) => Promise<unknown>;
      flush: undefined | (() => Promise<void>);
    },
  },
}));

vi.mock('react-native', () => ({ Platform: platform }));
vi.mock('expo', () => ({ requireOptionalNativeModule: () => native.module }));

/** 모듈은 파일을 처음 불러올 때 한 번 찾는다 — 경우마다 새로 불러온다 */
async function load() {
  vi.resetModules();
  return import('@/lib/webview-cookies');
}

const COOKIE_URL = 'https://dev.check-out.dev/auth';

function readsAs(value: unknown) {
  native.module = { get: async () => value, flush: undefined };
}

beforeEach(() => {
  platform.OS = 'ios';
  native.module = null;
});

describe('readWebViewCookie', () => {
  it('Next 가 인코딩해 심은 값을 풀어서 준다', async () => {
    readsAs('a%2Fb%3D');
    const { readWebViewCookie } = await load();
    expect(await readWebViewCookie(COOKIE_URL, 'c')).toBe('a/b=');
  });

  it('쿠키가 없거나 비워졌으면 null 이다', async () => {
    for (const value of [null, undefined, '']) {
      readsAs(value);
      const { readWebViewCookie } = await load();
      expect(await readWebViewCookie(COOKIE_URL, 'c')).toBeNull();
    }
  });

  it('네이티브 모듈이 없으면 null 이다', async () => {
    const { readWebViewCookie } = await load();
    expect(await readWebViewCookie(COOKIE_URL, 'c')).toBeNull();
  });
});

describe('flushWebViewCookies', () => {
  it('Android 에서만 부른다 — iOS 모듈에는 없다', async () => {
    readsAs(null);
    expect((await load()).flushWebViewCookies).not.toThrow();

    const flush = vi.fn(async () => {});
    native.module = { get: async () => null, flush };
    platform.OS = 'android';
    (await load()).flushWebViewCookies();
    expect(flush).toHaveBeenCalledOnce();
  });
});
