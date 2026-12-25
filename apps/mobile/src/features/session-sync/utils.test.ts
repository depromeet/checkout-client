// 잡으려는 실패:
// - 로그아웃하거나 앱을 다시 깔아 로그인 화면이 떴는데, 또는 새로 로그인했는데 알아채지 못한다
// - 업데이트 전부터 로그인돼 있던 사람 · 로그인할 때 받기에 실패한 사람이 앱을 열어도 세션을 받지 못한다
// - 공유 시트가 재발급 응답을 놓쳐 폐기된 토큰이 남았는데, 앱을 열어도 모르고 넘어가 다음 공유 때 로그인이 풀린다
// - 카카오 로그인 화면 · 비슷한 도메인을 우리 웹의 화면으로 읽는다
import { describe, expect, it } from 'vitest';

import {
  isLoginCallback,
  isPageShown,
  toSyncReason,
  toSyncStep,
} from '@/features/session-sync/utils';
import { type AppSession, appSessionSchema } from '@/lib/app-session/utils';

const WEB_ORIGIN = 'https://dev.check-out.dev';
const NOW = Date.parse('2026-12-24T09:00:00Z');
const DAY_MS = 86_400_000;

function sessionExpiringIn(
  days: number,
  accessTokenExpiresAt = '2026-12-24T09:30:00Z',
): AppSession {
  return appSessionSchema.parse({
    accessToken: 'app-access',
    accessTokenExpiresAt,
    refreshToken: 'app-refresh',
    refreshTokenExpiresAt: new Date(NOW + days * DAY_MS).toISOString(),
  });
}

describe('isLoginCallback', () => {
  it('로그인 제공자마다 다른 콜백을 알아본다', () => {
    expect(
      isLoginCallback(`${WEB_ORIGIN}/auth/kakao/callback?code=x`, WEB_ORIGIN),
    ).toBe(true);
    expect(
      isLoginCallback(`${WEB_ORIGIN}/auth/apple/callback`, WEB_ORIGIN),
    ).toBe(true);
  });

  it('로그인 시작 · 다른 화면 · 다른 출처의 콜백은 아니다', () => {
    for (const url of [
      `${WEB_ORIGIN}/auth/kakao/login`,
      `${WEB_ORIGIN}/chat`,
      'https://dev.check-out.dev.example.com/auth/kakao/callback',
      'not-a-url',
    ])
      expect(isLoginCallback(url, WEB_ORIGIN)).toBe(false);
  });
});

describe('isPageShown', () => {
  const signal = (platform: string, kind: 'load' | 'move', loading = false) =>
    isPageShown({ platform, kind, loading });

  it('iOS 는 다 뜬 뒤의 onLoad 만 믿는다 — 주소 바뀜은 문서를 열기 직전에도 loading: false 로 온다', () => {
    expect(signal('ios', 'move')).toBe(false);
    expect(signal('ios', 'load')).toBe(true);
  });

  it('Android 는 주소 바뀜을 믿는다 — onLoad 에는 화면 안 이동이 오지 않는다', () => {
    expect(signal('android', 'move')).toBe(true);
    expect(signal('android', 'load')).toBe(false);
  });

  it('불러오는 중이면 아직 그 화면이 아니다', () => {
    expect(signal('ios', 'load', true)).toBe(false);
    expect(signal('android', 'move', true)).toBe(false);
  });
});

describe('toSyncReason', () => {
  const move = (url: string, isFirstPage: boolean, isAfterLogin: boolean) =>
    toSyncReason({ url, isFirstPage, isAfterLogin }, WEB_ORIGIN);

  it('로그인 화면이 뜨면 로그아웃된 것이다 — 로그인이 실패해 돌아온 것도 같다', () => {
    expect(move(`${WEB_ORIGIN}/login?next=%2Fchat`, true, false)).toBe(
      'loggedOut',
    );
    expect(move(`${WEB_ORIGIN}/login?error=x`, false, true)).toBe('loggedOut');
  });

  it('콜백을 지나 처음 뜬 화면이면 방금 로그인한 것이다', () => {
    expect(move(`${WEB_ORIGIN}/signup/consent`, true, true)).toBe('loggedIn');
  });

  it('앱을 켜고 처음 뜬 화면과 그 뒤 이동을 가른다', () => {
    expect(move(`${WEB_ORIGIN}/chat`, true, false)).toBe('opened');
    expect(move(`${WEB_ORIGIN}/collection`, false, false)).toBe('moved');
  });

  it('우리 웹이 아닌 화면은 보지 않는다', () => {
    expect(move('https://accounts.kakao.com/login', false, false)).toBeNull();
    expect(move('about:blank', true, false)).toBeNull();
  });
});

describe('toSyncStep', () => {
  const stepOf = (session: AppSession | null, isOpening: boolean) =>
    toSyncStep({ session, isOpening, now: NOW });

  it('앱 세션이 없거나 끝났으면 새로 받는다', () => {
    for (const isOpening of [true, false]) {
      expect(stepOf(null, isOpening)).toBe('start');
      expect(stepOf(sessionExpiringIn(-1), isOpening)).toBe('start');
    }
  });

  it('액세스 토큰이 만료됐으면 앱을 열 때만 재발급해 본다 — 화면을 옮길 때마다 하지 않는다', () => {
    const accessExpired = sessionExpiringIn(14, '2026-12-24T08:59:00Z');
    expect(stepOf(accessExpired, true)).toBe('renew');
    expect(stepOf(accessExpired, false)).toBe('keep');
  });

  it('쓸 수 있는 세션이 있으면 그대로 둔다', () => {
    expect(stepOf(sessionExpiringIn(14), true)).toBe('keep');
    expect(stepOf(sessionExpiringIn(14), false)).toBe('keep');
  });
});
