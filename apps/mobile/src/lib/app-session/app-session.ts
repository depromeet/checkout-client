import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';

import { ApiError } from '@/lib/api/api-error';
import { type Method, request } from '@/lib/api/client';
import { logoutSchema } from '@/lib/app-session/api/logout.schema';
import { reissueSchema } from '@/lib/app-session/api/reissue.schema';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';
import {
  type AppSession,
  isRefreshExpired,
  needsReissue,
  parseStoredSession,
} from '@/lib/app-session/utils';

// 앱 전용 세션 — 웹뷰가 없는 공유 확장이 서버를 부를 때 쓴다(결정 기록 0025).
// 웹 세션(웹뷰의 httpOnly 쿠키)과 따로 둔 두 번째 로그인 묶음이라, 재발급해도 웹 세션의 토큰은 바뀌지 않는다.
// 토큰은 앱과 확장이 같이 읽는 키체인에만 두고 웹(JS 브리지)으로 넘기지 않는다.

/** 키체인 항목 이름 */
const SESSION_KEY = 'app-session';

/**
 * 앱과 공유 확장이 같이 읽는 키체인 묶음 — expo-share-extension 이 두 타깃에 다는 App Group(`group.` + 번들 ID) 이다.
 * App Group 은 키체인 공유 묶음으로도 쓸 수 있다. app.json 의 `ios.bundleIdentifier` 가 바뀌면 같이 바꾼다(다르면 시험이 실패한다).
 */
const ACCESS_GROUP = 'group.dev.checkout.app';

// 두 옵션은 iOS 에서만 쓰인다. 안드로이드는 공유 시트가 앱과 같은 프로세스라 묶음이 필요 없고,
// expo-secure-store 가 Android Keystore 로 암호화해 앱 저장소에 둔다(백업 제외는 app.json 의 expo-secure-store 플러그인 기본값).
const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  accessGroup: ACCESS_GROUP,
  // 기기를 잠그면 읽지 않고(확장은 잠금이 풀린 뒤에만 뜬다), 백업으로 다른 기기에 옮기지 않는다
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const AUTH_API = {
  reissue: '/auth/reissue',
  logout: '/auth/logout',
} as const;

export async function readAppSession(): Promise<AppSession | null> {
  return parseStoredSession(
    await SecureStore.getItemAsync(SESSION_KEY, STORE_OPTIONS),
  );
}

/** 새 토큰 쌍을 앱 세션으로 둔다 — 셸이 로그인 뒤 받은 세션 · 재발급 결과를 넣는다 */
export async function saveAppSession(session: AppSession): Promise<void> {
  await SecureStore.setItemAsync(
    SESSION_KEY,
    JSON.stringify(session),
    STORE_OPTIONS,
  );
}

export async function clearAppSession(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY, STORE_OPTIONS);
}

/**
 * 리프레시 토큰으로 새 토큰 쌍을 받아 **먼저 키체인에 쓰고** 액세스 토큰을 돌려준다.
 * 쓴 리프레시 토큰은 서버에서 폐기되고, 30초가 지나 다시 보내면 탈취로 보고 이 로그인 묶음을 지운다(A-2).
 * 그래서 받은 쌍을 쓰기 전에 저장한다 — 저장하기 전에 확장이 닫히면 다음에 옛 토큰을 보내게 된다.
 * 서버가 거절하면(401) 키체인을 비우고 `AppSessionEndedError` 를 던진다. 연결 끊김 등은 세션을 두고 그 오류를 던진다.
 */
async function reissue(refreshToken: string): Promise<string> {
  try {
    const next = await request('POST', AUTH_API.reissue, reissueSchema, {
      body: { refreshToken },
      accessToken: null,
    });
    await saveAppSession(next);
    return next.accessToken;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    await clearAppSession();
    throw new AppSessionEndedError('rejected');
  }
}

/** 진행 중인 재발급 — 열 때 여러 요청을 한꺼번에 보내도 재발급은 하나만 한다 */
let reissuing: Promise<string> | null = null;

/**
 * 재발급한 액세스 토큰. `staleAccessToken` 은 401 을 받은 토큰이다 —
 * 그사이 다른 요청이 이미 재발급해 키체인 토큰이 바뀌었으면 다시 재발급하지 않고 그것을 쓴다.
 */
function refreshAccessToken(staleAccessToken: string | null): Promise<string> {
  if (reissuing !== null) return reissuing;
  const pending = (async () => {
    const session = await readAppSession();
    if (session === null) throw new AppSessionEndedError('missing');
    const now = Date.now();
    const alreadyRefreshed =
      staleAccessToken !== null &&
      session.accessToken !== staleAccessToken &&
      !needsReissue(session, now);
    if (alreadyRefreshed) return session.accessToken;
    if (isRefreshExpired(session, now)) {
      await clearAppSession();
      throw new AppSessionEndedError('rejected');
    }
    return reissue(session.refreshToken);
  })();
  reissuing = pending;
  // 끝나면(성공 · 실패) 다음 재발급을 받는다. 실패는 기다린 쪽이 받으므로 여기서는 삼킨다
  pending
    .finally(() => {
      if (reissuing === pending) reissuing = null;
    })
    .catch(() => {});
  return pending;
}

/**
 * 진행 중인 재발급이 끝날 때까지 기다린다 — 실패해도 끝난 것이고, 없으면 바로 끝난다.
 * iOS 는 닫힌 공유 확장을 언제든 끝낸다(Apple App Extension 문서). 재발급 응답을 받기 전에 끝나면 서버가 이미 폐기한 토큰이
 * 키체인에 남아, 다음 공유 때 탈취로 보고 로그인이 풀린다(위 `reissue`).
 */
export async function settleReissue(): Promise<void> {
  if (reissuing === null) return;
  await reissuing.catch(() => undefined);
}

/** 지금 실을 액세스 토큰 — 없으면 `AppSessionEndedError`, 만료가 가까우면 먼저 재발급한다 */
async function getAccessToken(): Promise<string> {
  if (reissuing !== null) return reissuing;
  const session = await readAppSession();
  if (session === null) throw new AppSessionEndedError('missing');
  if (!needsReissue(session, Date.now())) return session.accessToken;
  return refreshAccessToken(null);
}

/**
 * 앱 세션을 쓸 수 있게 맞춘다 — 없으면 `AppSessionEndedError`, 만료가 가까우면 재발급한다.
 * 여러 API 를 한꺼번에 부르기 전에 한 번 부르면, 각 요청이 저마다 만료를 보고 재발급을 기다리지 않는다.
 */
export async function prepareAppSession(): Promise<void> {
  await getAccessToken();
}

/**
 * 앱 세션으로 서버를 부른다. 401 이면 재발급을 한 번 한 뒤 다시 보낸다.
 * 다시 보낸 요청도 401 이면(그사이 탈퇴 등) 세션을 비우고 `AppSessionEndedError` 를 던진다.
 */
export async function authorizedRequest<T extends z.ZodType>(
  method: Method,
  path: string,
  schema: T,
  body: unknown = null,
): Promise<z.infer<T>> {
  const accessToken = await getAccessToken();
  try {
    return await request(method, path, schema, { body, accessToken });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
  }
  const freshToken = await refreshAccessToken(accessToken);
  try {
    return await request(method, path, schema, {
      body,
      accessToken: freshToken,
    });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    await clearAppSession();
    throw new AppSessionEndedError('rejected');
  }
}

/**
 * 리프레시 토큰 하나로 앱 세션을 시작한다 — 곧바로 재발급해 받은 쌍을 둔다.
 * 지금은 dev 빌드의 시험용 세션 넣기만 쓴다. 셸이 로그인 뒤 세션을 받게 되면(결정 기록 0025 "받기") 그쪽은 `saveAppSession` 을 쓴다.
 */
export async function startAppSession(refreshToken: string): Promise<void> {
  await reissue(refreshToken);
}

/**
 * 앱 세션을 끝낸다 — 키체인을 비우고, 서버에서도 이 로그인 묶음을 지운다(A-3).
 * 웹에서 로그아웃했다는 알림(#321 브리지 형식)을 받으면 셸이 부른다. 그 전까지는 부르는 곳이 없다.
 * 키체인을 먼저 비운다 — 서버에 알리지 못해도 이 기기에서는 더 저장하지 않게.
 */
export async function endAppSession(): Promise<void> {
  const session = await readAppSession();
  await clearAppSession();
  if (session === null) return;
  try {
    await request('POST', AUTH_API.logout, logoutSchema, {
      body: { refreshToken: session.refreshToken },
      accessToken: null,
    });
  } catch {
    // 알릴 화면이 없다(로그아웃 뒤 정리). 서버에 남은 토큰은 쓰지 않으면 14일 뒤 끝난다
  }
}
