// 잡으려는 실패:
// - 답을 기다리는 동안 로그아웃하거나 계정을 바꿨는데, 늦게 온 세션이 저장돼 앞 계정에 담긴다(서버 스펙 A-9 "앱이 지킬 것")
// - 로그아웃이 진행 중인 요청을 기다리느라 그동안 앞 계정에 담긴다
// - 다른 계정으로 로그인했는데 새 세션을 받지 못하면 앞 계정의 세션이 그대로 남아 거기에 저장된다
// - 앱을 켤 때 이동 신호가 겹쳐 와 세션을 두 번 받는다
// - 한 번 실패한 뒤로 다시 맞추지 않는다 · 읽은 웹 토큰이 옛것이라 거절됐는데 다시 부르지 않거나, 거절될 때마다 계속 부른다
// - 쿠키를 잠깐 못 읽은 것만으로 멀쩡한 세션을 끝낸다
// - 로그아웃할 때 연결이 끊겨 서버에 알리지 못하면 기기에 토큰이 남는다
// - 공유 시트가 재발급 응답을 놓쳐 폐기된 토큰만 남았는데 앱을 열어도 복구되지 않는다
// - iOS 에서 다시 깐 앱을 열었는데, 앱을 지우기 전 세션이 키체인과 서버에 남는다(#407)
// - 웹이 쓰는 리프레시 토큰을 앱이 재발급하거나 로그아웃해 웹 로그인이 풀린다
//
// 흉내 내는 것: 웹뷰 쿠키 · 키체인 · 설치 표시(네이티브라 node 에서 못 부른다)과 서버 호출 한 겹(`request`).
// 늦은 응답 · 실패가 겹치는 순서는 진짜 서버로 재현하기 어려워 여기서 본다(C-44). 정상 흐름은 시뮬레이터 · 에뮬레이터에서 확인한다.
import * as SecureStore from 'expo-secure-store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clearSessionAfterWithdrawal,
  endSessionAfterLogout,
  syncAppSession,
} from '@/features/session-sync/sync-app-session';
import { ApiError } from '@/lib/api/api-error';
import { request } from '@/lib/api/client';
import { readAppSession } from '@/lib/app-session/app-session';
import { appSessionSchema } from '@/lib/app-session/utils';
import { readWebViewCookie } from '@/lib/webview-cookies';

const keychain = new Map<string, string>();
/** 지금 깔린 앱이 세션을 저장한 적이 있나 — 앱을 지우면 거짓이 되고, 키체인은 그대로다 */
let installMarked = false;

vi.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
  getItemAsync: vi.fn(async (key: string) => keychain.get(key) ?? null),
  setItemAsync: vi.fn(async (key: string, value: string) => {
    keychain.set(key, value);
  }),
  deleteItemAsync: vi.fn(async (key: string) => {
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
vi.mock('@/lib/webview-cookies', () => ({ readWebViewCookie: vi.fn() }));
vi.mock('@/lib/config', () => ({
  WEB_URL: new URL('https://dev.check-out.dev'),
}));

const requestMock = vi.mocked(request);
const cookieMock = vi.mocked(readWebViewCookie);

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/** 액세스 토큰이 `accessMinutes` 분 남은 세션 */
function sessionOf(account: string, accessMinutes: number) {
  const after = (ms: number) => new Date(Date.now() + ms).toISOString();
  return appSessionSchema.parse({
    accessToken: `${account}-access`,
    accessTokenExpiresAt: after(accessMinutes * MINUTE_MS),
    refreshToken: `${account}-refresh`,
    refreshTokenExpiresAt: after(14 * DAY_MS),
  });
}

function store(account: string, accessMinutes: number) {
  keychain.set(
    'app-session',
    JSON.stringify(sessionOf(account, accessMinutes)),
  );
}

type Reply = () => Promise<unknown>;

const OFFLINE: Reply = () =>
  Promise.reject(ApiError.fromNetwork(new Error('offline'), '/x', false));
const REJECTED: Reply = () =>
  Promise.reject(
    ApiError.fromResponse(
      401,
      { code: 'AUTH_INVALID_REFRESH_TOKEN', message: '' },
      '/x',
    ),
  );

/** 서버로 보낸 것 — `<API> <보낸 토큰>` */
let sent: string[] = [];

interface Replies {
  /** 공유 시트 세션 발급(A-9) */
  start: Reply;
  reissue: Reply;
  logout: Reply;
}

const NORMAL: Replies = {
  start: async () => sessionOf('new', 30),
  reissue: async () => sessionOf('renewed', 30),
  logout: async () => null,
};

/** 새로 받기 · 재발급 · 로그아웃의 답을 정한다 */
function serve(replies: Partial<Replies>) {
  const { start, reissue, logout } = { ...NORMAL, ...replies };
  requestMock.mockImplementation(async (_method, path, _schema, { body }) => {
    sent.push(`${path} ${JSON.stringify(body)}`);
    if (path === '/auth/logout') return logout();
    return path === '/auth/reissue' ? reissue() : start();
  });
}

const SHARE_SESSION = '/auth/share-session';
const sentTo = (path: string) =>
  sent.filter((entry) => entry.startsWith(`${path} `));

/** 답을 붙잡아 두었다가 `answer` 를 부를 때 준다 */
function held(session: unknown) {
  let answer: () => void = () => {};
  const reply: Reply = () =>
    new Promise((resolve) => {
      answer = () => resolve(session);
    });
  return { reply, answer: () => answer() };
}

beforeEach(() => {
  keychain.clear();
  installMarked = true;
  sent = [];
  vi.mocked(SecureStore.setItemAsync).mockClear();
  cookieMock.mockReset().mockResolvedValue('web-refresh');
  serve({});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('로그인', () => {
  it('웹 로그인의 토큰으로 받아 둔다. 웹의 토큰은 재발급하지도 로그아웃하지도 않는다', async () => {
    await syncAppSession('loggedIn');

    expect(await readAppSession()).toMatchObject({
      refreshToken: 'new-refresh',
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain('web-refresh');
    expect(sentTo('/auth/reissue')).toEqual([]);
    expect(sentTo('/auth/logout')).toEqual([]);
  });

  it('이동 신호가 겹쳐 와도 한 번만 받는다', async () => {
    await Promise.all([
      syncAppSession('opened'),
      syncAppSession('moved'),
      syncAppSession('moved'),
    ]);

    expect(sent).toHaveLength(1);
  });

  it('남은 세션이 있으면 서버에서도 끊고 새로 받는다', async () => {
    store('old', 30);

    await syncAppSession('loggedIn');

    expect(sentTo('/auth/logout')[0]).toContain('old-refresh');
    expect(await readAppSession()).toMatchObject({
      refreshToken: 'new-refresh',
    });
  });

  it('새 세션을 받지 못해도 앞 계정의 세션은 남기지 않는다', async () => {
    store('old', 30);
    serve({ start: OFFLINE });

    await syncAppSession('loggedIn');

    expect(await readAppSession()).toBeNull();
  });

  it('받는 중에 다른 계정으로 로그인하면 앞 계정의 늦은 세션을 버린다', async () => {
    const late = held(sessionOf('first', 30));
    serve({ start: late.reply });
    const first = syncAppSession('loggedIn');
    await vi.waitFor(() => expect(sentTo(SHARE_SESSION)).toHaveLength(1));

    // 앞 요청이 끝나지 않았어도 새 계정의 세션을 바로 받는다
    serve({ start: async () => sessionOf('second', 30) });
    await syncAppSession('loggedIn');
    late.answer();
    await first;

    expect(await readAppSession()).toMatchObject({
      refreshToken: 'second-refresh',
    });
    expect(sentTo('/auth/logout')[0]).toContain('first-refresh');
  });

  it('앞 로그인 때 밀려 있던 일은 새 로그인 뒤에 하지 않는다 — 세션을 두 번 받지 않게', async () => {
    const stale = held(sessionOf('stale', 30));
    store('old', -1);
    serve({ reissue: stale.reply });
    const opening = syncAppSession('opened');
    const waiting = syncAppSession('moved');
    await vi.waitFor(() => expect(sentTo('/auth/reissue')).toHaveLength(1));

    const next = held(sessionOf('next', 30));
    serve({ start: next.reply });
    const login = syncAppSession('loggedIn');
    await vi.waitFor(() => expect(sentTo(SHARE_SESSION)).toHaveLength(1));
    stale.answer();
    await Promise.all([opening, waiting]);
    next.answer();
    await login;

    expect(sentTo(SHARE_SESSION)).toHaveLength(1);
    expect(await readAppSession()).toMatchObject({
      refreshToken: 'next-refresh',
    });
  });

  it('거절되면 웹 토큰을 다시 읽어 한 번만 더 부른다', async () => {
    cookieMock
      .mockResolvedValueOnce('web-old')
      .mockResolvedValueOnce('web-latest');
    serve({ start: REJECTED });

    await syncAppSession('loggedIn');

    expect(sentTo(SHARE_SESSION)).toEqual([
      expect.stringContaining('web-old'),
      expect.stringContaining('web-latest'),
    ]);
    expect(await readAppSession()).toBeNull();
  });

  it('다시 읽어도 같은 토큰이면 또 부르지 않는다', async () => {
    serve({ start: REJECTED });

    await syncAppSession('loggedIn');

    expect(sentTo(SHARE_SESSION)).toHaveLength(1);
  });

  it('쿠키를 못 읽으면 있던 세션을 그대로 둔다', async () => {
    store('old', -1);
    cookieMock.mockResolvedValue(null);

    await syncAppSession('opened');

    expect(sent).toEqual([]);
    expect(await readAppSession()).toMatchObject({
      refreshToken: 'old-refresh',
    });
  });

  it('받지 못했으면 다음 이동 때 다시 받는다', async () => {
    serve({ start: OFFLINE });
    await syncAppSession('loggedIn');
    expect(await readAppSession()).toBeNull();

    serve({});
    await syncAppSession('moved');

    expect(await readAppSession()).toMatchObject({
      refreshToken: 'new-refresh',
    });
  });
});

describe('로그아웃 · 탈퇴', () => {
  it('진행 중인 재발급을 기다리지 않고 바로 지운다', async () => {
    const late = held(sessionOf('late', 30));
    store('old', -1);
    serve({ reissue: late.reply });

    const opening = syncAppSession('opened');
    await vi.waitFor(() => expect(sentTo('/auth/reissue')).toHaveLength(1));
    await endSessionAfterLogout();
    expect(await readAppSession()).toBeNull();

    late.answer();
    await opening;
    expect(await readAppSession()).toBeNull();
    expect(sentTo(SHARE_SESSION)).toEqual([]);
  });

  it('받는 중에 로그아웃하면 늦게 온 세션을 저장하지 않고 서버에서도 지운다', async () => {
    const late = held(sessionOf('late', 30));
    serve({ start: late.reply });

    const login = syncAppSession('loggedIn');
    await vi.waitFor(() => expect(sentTo(SHARE_SESSION)).toHaveLength(1));
    await endSessionAfterLogout();
    late.answer();
    await login;

    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
    expect(sentTo('/auth/logout')[0]).toContain('late-refresh');
  });

  it('연결이 끊겨 서버에 알리지 못해도 이 기기의 토큰은 지운다', async () => {
    store('old', 30);
    serve({ logout: OFFLINE });

    await endSessionAfterLogout();

    expect(await readAppSession()).toBeNull();
    expect(sentTo('/auth/logout')).toHaveLength(1);
  });

  it('로그아웃 알림이 안 와도 로그인 화면이 뜨면 끝낸다', async () => {
    store('old', 30);
    cookieMock.mockResolvedValue(null);

    await syncAppSession('loggedOut');

    expect(await readAppSession()).toBeNull();
    expect(sentTo('/auth/logout')[0]).toContain('old-refresh');
  });

  it('탈퇴하면 이 기기에서만 비운다 — 서버는 이미 지웠다', async () => {
    store('old', 30);

    await clearSessionAfterWithdrawal();

    expect(await readAppSession()).toBeNull();
    expect(sent).toEqual([]);
  });
});

describe('앱을 지웠다 다시 깐 뒤 처음 열면', () => {
  beforeEach(() => {
    store('before-reinstall', 30);
    installMarked = false;
  });

  it('로그인 화면이 뜰 때 예전 세션을 키체인과 서버에서 지운다', async () => {
    cookieMock.mockResolvedValue(null);

    await syncAppSession('loggedOut');

    expect(keychain.size).toBe(0);
    expect(sentTo('/auth/logout')[0]).toContain('before-reinstall-refresh');
  });

  it('로그인하면 새로 받은 세션을 쓴다', async () => {
    await syncAppSession('loggedOut');
    await syncAppSession('loggedIn');

    expect(await readAppSession()).toMatchObject({
      refreshToken: 'new-refresh',
    });
  });
});

it('설치 표시가 생기기 전 버전에서 업데이트했으면, 앱을 열 때 새로 받는다', async () => {
  store('before-update', 30);
  installMarked = false;

  await syncAppSession('opened');

  expect(sentTo(SHARE_SESSION)).toHaveLength(1);
  expect(await readAppSession()).toMatchObject({
    refreshToken: 'new-refresh',
  });
});

describe('앱을 열 때 재발급', () => {
  it('액세스 토큰이 만료됐으면 재발급해 14일을 다시 센다', async () => {
    store('old', -1);

    await syncAppSession('opened');

    expect(sentTo('/auth/reissue')[0]).toContain('old-refresh');
    expect(await readAppSession()).toMatchObject({
      refreshToken: 'renewed-refresh',
    });
  });

  it('폐기된 토큰만 남아 서버가 거절하면 웹 로그인으로 새로 받는다', async () => {
    store('stale', -1);
    serve({ reissue: REJECTED });

    await syncAppSession('opened');

    expect(sentTo(SHARE_SESSION)).toHaveLength(1);
    expect(await readAppSession()).toMatchObject({
      refreshToken: 'new-refresh',
    });
  });

  it('연결이 끊겨 재발급하지 못하면 있던 세션을 그대로 둔다', async () => {
    store('old', -1);
    serve({ reissue: OFFLINE });

    await syncAppSession('opened');

    expect(await readAppSession()).toMatchObject({
      refreshToken: 'old-refresh',
    });
  });
});
