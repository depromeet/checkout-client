// 잡으려는 실패: 로그인 뒤 다른 사이트로 보내는 열린 리다이렉트, 로그인 화면 · 인증 경로 · 가입 동의로 돌아와 맴돌기,
// proxy 가 로그인 안 된 사람을 회원 화면에 들이거나 로그인된 사람에게 로그인 화면을 보임
import { describe, expect, it } from 'vitest';

import {
  toLoginPath,
  toProxyRedirect,
  toSafeNextPath,
  withNextPath,
} from '@/lib/api/session-routes';

describe('toSafeNextPath', () => {
  it('사이트 안의 경로는 쿼리까지 그대로 둔다', () => {
    expect(toSafeNextPath('/items/1?tab=memo')).toBe('/items/1?tab=memo');
  });

  it.each([
    ['없음', null],
    ['다른 사이트 주소', 'https://evil.com'],
    ['프로토콜 생략 주소', '//evil.com'],
    ['역슬래시 주소', '/\\evil.com'],
    ['URL 이 지우는 탭을 끼운 주소', '/\t/evil.com'],
    ['URL 이 지우는 줄바꿈을 끼운 주소', '/\n/evil.com'],
    ['점 경로를 풀면 // 가 되는 주소', '/.//evil.com'],
    ['상위 경로를 풀면 // 가 되는 주소', '/a/..//evil.com'],
    ['로그인 화면', '/login?next=/a'],
    ['인증 라우트', '/auth/kakao/callback'],
    ['가입 동의', '/signup/consent'],
    ['돌아갈 곳이 붙은 가입 동의', '/signup/consent?next=/chat'],
    ['다시 동의에서 여는 회원탈퇴', '/signup/withdraw'],
  ])('%s 이면 첫 화면으로 바꾼다', (_, value) => {
    expect(toSafeNextPath(value)).toBe('/');
  });

  it('이름이 login 으로 시작할 뿐인 다른 경로는 막지 않는다', () => {
    expect(toSafeNextPath('/login-help')).toBe('/login-help');
  });
});

describe('로그인 주소', () => {
  it('돌아갈 곳을 next 로 싣는다', () => {
    expect(toLoginPath('/items?tab=1')).toBe('/login?next=%2Fitems%3Ftab%3D1');
  });

  it('가입 동의로 돌아가게 하지 않는다 — 동의 뒤 양식이 다시 뜨지 않게', () => {
    expect(withNextPath('/signup/consent', '/signup/consent')).toBe(
      '/signup/consent',
    );
  });

  it('돌아갈 곳이 첫 화면이거나 안전하지 않으면 next 를 붙이지 않는다', () => {
    expect(toLoginPath('/')).toBe('/login');
    expect(toLoginPath('https://evil.com')).toBe('/login');
  });
});

describe('toProxyRedirect', () => {
  const guest = { search: '', hasSession: false };
  const member = { search: '', hasSession: true };

  it.each([
    // 첫 화면은 돌아갈 곳을 달지 않는다 — 로그인 뒤 저장물이 있는지 보고 다시 가른다(#461)
    ['/', '/login'],
    ['/chat', '/login?next=%2Fchat'],
    ['/collection/3', '/login?next=%2Fcollection%2F3'],
    ['/import', '/login?next=%2Fimport'],
    ['/mypage/account', '/login?next=%2Fmypage%2Faccount'],
    // 가입 동의는 돌아갈 곳에서 빠진다 — 로그인 뒤 콜백이 동의가 남았으면 다시 보낸다
    ['/signup/consent', '/login'],
    ['/signup/withdraw', '/login'],
  ])(
    '로그인 안 된 사람이 회원 화면(%s)에 오면 로그인 화면으로',
    (pathname, to) => {
      expect(toProxyRedirect({ ...guest, pathname })).toBe(to);
    },
  );

  it('돌아갈 곳에 쿼리까지 싣는다', () => {
    expect(
      toProxyRedirect({
        pathname: '/collection',
        search: '?tab=1',
        hasSession: false,
      }),
    ).toBe('/login?next=%2Fcollection%3Ftab%3D1');
  });

  it.each(['/login', '/terms', '/privacy-policy', '/ai-consent', '/chatting'])(
    '로그인 안 됐어도 회원 화면이 아니면(%s) 그대로 둔다',
    (pathname) => {
      expect(toProxyRedirect({ ...guest, pathname })).toBeNull();
    },
  );

  it('로그인된 사람이 로그인 화면에 오면 첫 화면으로', () => {
    expect(toProxyRedirect({ ...member, pathname: '/login' })).toBe('/');
  });

  it('로그인된 사람이 로그인 화면에 오면 돌아갈 곳으로 — 밖으로 나가는 주소는 첫 화면', () => {
    expect(
      toProxyRedirect({
        pathname: '/login',
        search: '?next=%2Fmypage',
        hasSession: true,
      }),
    ).toBe('/mypage');
    expect(
      toProxyRedirect({
        pathname: '/login',
        search: '?next=%2F%2Fevil.com',
        hasSession: true,
      }),
    ).toBe('/');
  });

  it.each(['/chat', '/mypage', '/signup/consent'])(
    '로그인된 사람은 회원 화면(%s)을 그대로 본다',
    (pathname) => {
      expect(toProxyRedirect({ ...member, pathname })).toBeNull();
    },
  );
});
