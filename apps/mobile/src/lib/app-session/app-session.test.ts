// 잡으려는 실패:
// - 재발급으로 받은 새 토큰 쌍을 저장하기 전에 써서, 그사이 확장이 닫히면 폐기된 옛 토큰이 남는다(30초 뒤 탈취로 보고 세션이 지워진다)
// - 열 때 여러 요청이 동시에 재발급해 같은 리프레시 토큰을 두 번 쓴다
// - 401 뒤 재발급 · 다시 보내기를 하지 않거나, 다시 보낸 요청도 401 인데 세션을 남긴다
// - 서버가 거절한 세션을 키체인에 남기거나, 연결 끊김만으로 세션을 지운다
// - 재발급을 기다리는 동안 앱에서 로그아웃하거나 계정을 바꿨는데, 늦게 온 답이 앞 계정의 세션을 되살리거나 새 계정의 세션을 덮고 지운다
// - iOS 에서 앱을 지웠다 다시 깔고 열기 전에 공유하면, 키체인에 남은 예전 계정의 세션으로 담긴다(#407)
// - 키체인에 쓰지 못했는데 설치 표시만 남아, 앱을 지우기 전 세션이 되살아난다
// - 빌드의 App Group 과 다른 키체인 묶음을 봐서 앱과 확장이 세션을 나누지 못한다(오류 없이 앱을 열라는 안내만 나온다)
//
// 흉내 내는 것: 키체인 · 설치 표시(네이티브 모듈이라 node 에서 못 부른다)와 서버 호출 한 겹(`request`).
// 재발급 순서 · 동시성은 진짜 서버로 재현하기 어려워 여기서 본다(C-44). 응답 모양은 시뮬레이터에서 dev 서버로 확인한다.
import * as SecureStore from 'expo-secure-store';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/api-error';
import { request } from '@/lib/api/client';
import { reissueSchema } from '@/lib/app-session/api/reissue.schema';
import {
  authorizedRequest,
  prepareAppSession,
  readAppSession,
  startAppSession,
} from '@/lib/app-session/app-session';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';
import { APP_GROUP } from '@/lib/app-variant';

const keychain = new Map<string, string>();
const events: string[] = [];
/** 지금 깔린 앱이 세션을 저장한 적이 있나 — 앱을 지우면 거짓이 되고, 키체인은 그대로다 */
let installMarked = false;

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

vi.mock('@/lib/app-session/install-mark', () => ({
  hasInstallMark: () => installMarked,
  leaveInstallMark: () => {
    installMarked = true;
  },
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
  installMarked = true;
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

describe('답을 기다리는 동안 앱에서 로그인이 바뀌면', () => {
  /** 재발급 요청이 간 뒤 `change` 가 일어나고, 그다음에 답이 온다 */
  async function reissueDuring(
    change: () => void,
    reply: () => Promise<unknown>,
  ) {
    storeSession('old', 10_000);
    let respond: () => void = () => {};
    const changed = new Promise<void>((resolve) => {
      respond = resolve;
    });
    serve({
      reissue: () => changed.then(reply),
      api: async () => ({ accessToken: 'ok' }),
    });
    const sent = authorizedRequest('GET', '/members/me', okSchema);
    // 아래에서 결과를 보기 전에 실패해도 '처리 안 한 실패'로 잡히지 않게
    sent.catch(() => {});
    await vi.waitFor(() => expect(events).toContain('reissue'));
    change();
    respond();
    return sent;
  }
  const lateSession = async () => tokenPair('late', 1_800_000);
  const lateRejection = async () => {
    throw unauthorized();
  };

  it('로그아웃했으면 늦게 온 세션을 저장하지 않고 세션이 없다고 알린다', async () => {
    await expect(
      reissueDuring(() => keychain.clear(), lateSession),
    ).rejects.toMatchObject({ reason: 'missing' });
    expect(events).toEqual(['reissue']);
  });

  it('다른 계정으로 바뀌었으면 늦게 온 세션을 버리고 새 계정으로 보낸다', async () => {
    await reissueDuring(() => storeSession('next', 1_800_000), lateSession);

    expect(events).toEqual(['reissue', 'api:next']);
    expect(await readAppSession()).toMatchObject({ accessToken: 'next' });
  });

  it('늦게 온 거절이 새 계정의 세션을 지우지 않는다', async () => {
    await reissueDuring(() => storeSession('next', 1_800_000), lateRejection);

    expect(events).toEqual(['reissue', 'api:next']);
    expect(await readAppSession()).toMatchObject({ accessToken: 'next' });
  });

  it('요청이 거절되는 사이 계정이 바뀌었어도 새 계정의 세션을 지우지 않는다', async () => {
    storeSession('old', 1_800_000);
    serve({
      reissue: async () => tokenPair('new', 1_800_000),
      api: async (accessToken) => {
        if (accessToken === 'new') storeSession('next', 1_800_000);
        throw unauthorized();
      },
    });

    await expect(
      authorizedRequest('GET', '/members/me', okSchema),
    ).rejects.toMatchObject({ reason: 'rejected' });
    expect(await readAppSession()).toMatchObject({ accessToken: 'next' });
  });
});

describe('앱을 지웠다 다시 깔고 열기 전이면', () => {
  beforeEach(() => {
    storeSession('before-reinstall', 1_800_000);
    installMarked = false;
  });

  it('키체인에 남은 예전 세션을 쓰지 않는다 — 서버를 부르지 않고 세션이 없다고 알린다', async () => {
    serve({
      reissue: async () => tokenPair('new', 1_800_000),
      api: async () => ({ accessToken: 'ok' }),
    });

    await expect(
      authorizedRequest('POST', '/items', okSchema),
    ).rejects.toMatchObject({ reason: 'missing' });
    expect(events).toEqual([]);
  });

  it('앱에서 새로 받은 세션은 쓴다', async () => {
    requestMock.mockResolvedValue(tokenPair('new', 1_800_000));

    await startAppSession('web-refresh', () => true);

    expect(await readAppSession()).toMatchObject({ accessToken: 'new' });
  });

  it('새 세션을 키체인에 쓰지 못하면 예전 세션도 되살아나지 않는다', async () => {
    requestMock.mockResolvedValue(tokenPair('new', 1_800_000));
    vi.mocked(SecureStore.setItemAsync).mockRejectedValueOnce(
      new Error('keychain'),
    );

    await expect(startAppSession('web-refresh', () => true)).rejects.toThrow(
      'keychain',
    );
    expect(await readAppSession()).toBeNull();
  });
});

it('키체인 묶음은 이 빌드의 App Group 이다', async () => {
  await readAppSession();
  expect(SecureStore.getItemAsync).toHaveBeenCalledWith(
    'app-session',
    expect.objectContaining({ accessGroup: APP_GROUP }),
  );
});
