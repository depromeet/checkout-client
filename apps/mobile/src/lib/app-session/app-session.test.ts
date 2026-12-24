// 잡으려는 실패:
// - 재발급으로 받은 새 토큰 쌍을 저장하기 전에 써서, 그사이 확장이 닫히면 폐기된 옛 토큰이 남는다(30초 뒤 탈취로 보고 세션이 지워진다)
// - 열 때 여러 요청이 동시에 재발급해 같은 리프레시 토큰을 두 번 쓴다
// - 401 뒤 재발급 · 다시 보내기를 하지 않거나, 다시 보낸 요청도 401 인데 세션을 남긴다
// - 서버가 거절한 세션을 키체인에 남기거나, 연결 끊김만으로 세션을 지운다
// - 확장이 닫히기 전에 진행 중인 재발급을 기다리지 않아, 서버가 폐기한 옛 토큰이 키체인에 남는다
// - app.json 의 번들 ID 만 바뀌어 앱과 확장이 서로 다른 키체인 묶음을 본다(오류 없이 로그인 안내만 나온다)
//
// 흉내 내는 것: 키체인(네이티브 모듈이라 node 에서 못 부른다)과 서버 호출 한 겹(`request`).
// 재발급 순서 · 동시성은 진짜 서버로 재현하기 어려워 여기서 본다(C-44). 응답 모양은 시뮬레이터에서 dev 서버로 확인한다.
import { readFileSync } from 'node:fs';

import * as SecureStore from 'expo-secure-store';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ApiError } from '@/lib/api/api-error';
import { request } from '@/lib/api/client';
import { reissueSchema } from '@/lib/app-session/api/reissue.schema';
import {
  authorizedRequest,
  prepareAppSession,
  readAppSession,
  settleReissue,
} from '@/lib/app-session/app-session';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';

const keychain = new Map<string, string>();
const events: string[] = [];

vi.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
  getItemAsync: vi.fn(async (key: string) => keychain.get(key) ?? null),
  // 키체인 쓰기는 네이티브로 넘어가 끝나기까지 시간이 걸린다 — 끝난 때를 기록해 "저장을 기다린 뒤 썼나"를 본다
  setItemAsync: vi.fn(async (key: string, value: string) => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    events.push(`save:${JSON.parse(value).accessToken}`);
    keychain.set(key, value);
  }),
  deleteItemAsync: vi.fn(async (key: string) => {
    events.push('clear');
    keychain.delete(key);
  }),
}));

vi.mock('@/lib/api/client', () => ({ request: vi.fn() }));

const requestMock = vi.mocked(request);
const okSchema = reissueSchema.pick({ accessToken: true });

function tokenPair(accessToken: string, accessExpiresInMs: number) {
  return reissueSchema.parse({
    accessToken,
    accessTokenExpiresAt: new Date(
      Date.now() + accessExpiresInMs,
    ).toISOString(),
    refreshToken: `refresh-of-${accessToken}`,
    refreshTokenExpiresAt: new Date(Date.now() + 14 * 86_400_000).toISOString(),
  });
}

function storeSession(accessToken: string, accessExpiresInMs: number) {
  keychain.set(
    'app-session',
    JSON.stringify(tokenPair(accessToken, accessExpiresInMs)),
  );
}

function unauthorized() {
  return ApiError.fromResponse(
    401,
    { code: 'AUTH_TOKEN_EXPIRED', message: '' },
    '/x',
  );
}

/** 재발급(`/auth/reissue`)은 `reissue` 를, 나머지는 `api` 를 따른다. 부른 순서를 `events` 에 남긴다 */
function serve(handlers: {
  reissue: () => Promise<unknown>;
  api: (accessToken: string | null) => Promise<unknown>;
}) {
  requestMock.mockImplementation(async (_method, path, _schema, options) => {
    if (path === '/auth/reissue') {
      events.push('reissue');
      return handlers.reissue();
    }
    events.push(`api:${options.accessToken}`);
    return handlers.api(options.accessToken);
  });
}

beforeEach(() => {
  keychain.clear();
  events.length = 0;
  requestMock.mockReset();
});

describe('authorizedRequest', () => {
  it('만료가 가까우면 재발급한 쌍을 먼저 저장한 뒤 새 토큰으로 보낸다', async () => {
    storeSession('old', 10_000);
    serve({
      reissue: async () => tokenPair('new', 1_800_000),
      api: async () => ({ accessToken: 'ok' }),
    });

    await authorizedRequest('GET', '/import/limits', okSchema);

    expect(events).toEqual(['reissue', 'save:new', 'api:new']);
  });

  it('여러 요청이 동시에 만료를 봐도 재발급은 한 번이다', async () => {
    storeSession('old', 10_000);
    serve({
      reissue: async () => tokenPair('new', 1_800_000),
      api: async () => ({ accessToken: 'ok' }),
    });

    await prepareAppSession();
    await Promise.all([
      authorizedRequest('GET', '/import/limits', okSchema),
      authorizedRequest('GET', '/members/me', okSchema),
    ]);

    expect(events.filter((event) => event === 'reissue')).toHaveLength(1);
  });

  it('401 이면 재발급하고 한 번 다시 보낸다', async () => {
    storeSession('old', 1_800_000);
    serve({
      reissue: async () => tokenPair('new', 1_800_000),
      api: async (accessToken) => {
        if (accessToken === 'old') throw unauthorized();
        return { accessToken: 'ok' };
      },
    });

    await authorizedRequest('POST', '/items', okSchema, {
      url: 'https://a.com',
    });

    expect(events).toEqual(['api:old', 'reissue', 'save:new', 'api:new']);
  });

  it('다시 보낸 요청도 401 이면 세션을 비우고 세션이 끝났다고 알린다', async () => {
    storeSession('old', 1_800_000);
    serve({
      reissue: async () => tokenPair('new', 1_800_000),
      api: async () => {
        throw unauthorized();
      },
    });

    await expect(
      authorizedRequest('GET', '/members/me', okSchema),
    ).rejects.toBeInstanceOf(AppSessionEndedError);
    expect(await readAppSession()).toBeNull();
  });

  it('재발급을 서버가 거절하면 세션을 비운다', async () => {
    storeSession('old', 10_000);
    serve({
      reissue: async () => {
        throw ApiError.fromResponse(
          401,
          { code: 'AUTH_INVALID_REFRESH_TOKEN', message: '' },
          '/auth/reissue',
        );
      },
      api: async () => ({ accessToken: 'ok' }),
    });

    await expect(prepareAppSession()).rejects.toMatchObject({
      reason: 'rejected',
    });
    expect(await readAppSession()).toBeNull();
  });

  it('재발급이 연결 끊김으로 실패하면 세션을 남긴다 — 다음에 다시 재발급한다', async () => {
    storeSession('old', 10_000);
    serve({
      reissue: async () => {
        throw ApiError.fromNetwork(
          new Error('offline'),
          '/auth/reissue',
          false,
        );
      },
      api: async () => ({ accessToken: 'ok' }),
    });

    await expect(prepareAppSession()).rejects.toMatchObject({
      kind: 'network',
    });
    expect(await readAppSession()).toMatchObject({ accessToken: 'old' });
    expect(events).not.toContain('clear');
  });

  it('세션이 없으면 서버를 부르지 않고 세션이 없다고 알린다', async () => {
    serve({
      reissue: async () => tokenPair('new', 1_800_000),
      api: async () => ({ accessToken: 'ok' }),
    });

    await expect(prepareAppSession()).rejects.toMatchObject({
      reason: 'missing',
    });
    expect(events).toEqual([]);
  });
});

describe('settleReissue', () => {
  it('진행 중인 재발급이 새 쌍을 저장할 때까지 기다린다', async () => {
    storeSession('old', 10_000);
    let respond = () => {};
    serve({
      reissue: () =>
        new Promise((resolve) => {
          respond = () => resolve(tokenPair('new', 1_800_000));
        }),
      api: async () => ({ accessToken: 'ok' }),
    });

    const preparing = prepareAppSession();
    await vi.waitFor(() => expect(events).toEqual(['reissue']));
    const settled = settleReissue().then(() => events.push('settled'));
    respond();
    await settled;

    expect(events).toEqual(['reissue', 'save:new', 'settled']);
    await preparing;
  });

  it('재발급이 실패해도, 진행 중인 것이 없어도 끝난다', async () => {
    await expect(settleReissue()).resolves.toBeUndefined();

    storeSession('old', 10_000);
    serve({
      reissue: async () => {
        throw ApiError.fromNetwork(new Error('offline'), '/auth/reissue', true);
      },
      api: async () => ({ accessToken: 'ok' }),
    });
    const failing =
      expect(prepareAppSession()).rejects.toBeInstanceOf(ApiError);
    await expect(settleReissue()).resolves.toBeUndefined();
    await failing;
  });
});

it('키체인 묶음은 app.json 번들 ID 의 App Group 이다', async () => {
  const { expo } = z
    .object({
      expo: z.object({ ios: z.object({ bundleIdentifier: z.string() }) }),
    })
    .parse(
      JSON.parse(
        readFileSync(new URL('../../../app.json', import.meta.url), 'utf8'),
      ),
    );
  await readAppSession();
  expect(SecureStore.getItemAsync).toHaveBeenCalledWith(
    'app-session',
    expect.objectContaining({
      accessGroup: `group.${expo.ios.bundleIdentifier}`,
    }),
  );
});
