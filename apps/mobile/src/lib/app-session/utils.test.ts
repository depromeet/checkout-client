// 잡으려는 실패:
// - 액세스 토큰이 곧 만료되는데 그대로 보내 401 을 한 번 더 받는다(시트가 늦게 뜬다)
// - 만료 시각을 읽지 못했을 때 재발급하지 않아 계속 401 을 받는다
// - 끝난 리프레시 토큰을 서버로 보낸다 · 아직 쓸 수 있는 토큰을 끝났다고 본다
// - 키체인의 깨진 값 · 옛 모양을 세션으로 믿는다
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import {
  ACCESS_TOKEN_EXPIRY_MARGIN_MS,
  type AppSession,
  appSessionSchema,
  isRefreshExpired,
  needsReissue,
  parseStoredSession,
} from '@/lib/app-session/utils';

const NOW = Date.parse('2026-12-17T03:00:00Z');

function session(
  overrides: Partial<z.input<typeof appSessionSchema>>,
): AppSession {
  return appSessionSchema.parse({
    accessToken: 'access',
    accessTokenExpiresAt: '2026-12-17T03:30:00Z',
    refreshToken: 'refresh',
    refreshTokenExpiresAt: '2026-12-31T03:00:00Z',
    ...overrides,
  });
}

describe('needsReissue', () => {
  it('만료까지 여유가 있으면 그대로 쓴다', () => {
    expect(needsReissue(session({}), NOW)).toBe(false);
  });

  it('만료 1분 전부터 재발급한다', () => {
    const expiresAt = new Date(NOW + ACCESS_TOKEN_EXPIRY_MARGIN_MS);
    expect(
      needsReissue(
        session({ accessTokenExpiresAt: expiresAt.toISOString() }),
        NOW,
      ),
    ).toBe(true);
    expect(
      needsReissue(
        session({
          accessTokenExpiresAt: new Date(
            expiresAt.getTime() + 1_000,
          ).toISOString(),
        }),
        NOW,
      ),
    ).toBe(false);
  });

  it('만료 시각을 읽지 못하면 재발급한다', () => {
    const broken = { ...session({}), accessTokenExpiresAt: 'not-a-date' };
    expect(needsReissue(broken, NOW)).toBe(true);
  });
});

describe('isRefreshExpired', () => {
  it('만료 시각이 지났으면 끝났다', () => {
    expect(
      isRefreshExpired(
        session({ refreshTokenExpiresAt: '2026-12-17T02:59:59Z' }),
        NOW,
      ),
    ).toBe(true);
    expect(isRefreshExpired(session({}), NOW)).toBe(false);
  });

  it('만료 시각을 읽지 못하면 서버에 판단을 맡긴다', () => {
    const broken = { ...session({}), refreshTokenExpiresAt: 'not-a-date' };
    expect(isRefreshExpired(broken, NOW)).toBe(false);
  });
});

describe('parseStoredSession', () => {
  it('저장한 세션을 그대로 읽는다', () => {
    const stored = session({});
    expect(parseStoredSession(JSON.stringify(stored))).toEqual(stored);
  });

  it('없거나 깨졌거나 모양이 다르면 null 이다', () => {
    expect(parseStoredSession(null)).toBeNull();
    expect(parseStoredSession('{')).toBeNull();
    expect(parseStoredSession(JSON.stringify({ accessToken: 'a' }))).toBeNull();
  });
});
