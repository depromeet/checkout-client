import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';

import { ApiError } from '@/lib/api/api-error';
import { type Method, request } from '@/lib/api/client';
import { logoutSchema } from '@/lib/app-session/api/logout.schema';
import { reissueSchema } from '@/lib/app-session/api/reissue.schema';
import { shareSessionSchema } from '@/lib/app-session/api/share-session.schema';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';
import {
  hasInstallMark,
  leaveInstallMark,
} from '@/lib/app-session/install-mark';
import {
  type AppSession,
  isRefreshExpired,
  needsReissue,
  parseStoredSession,
} from '@/lib/app-session/utils';
import { APP_GROUP } from '@/lib/app-variant';

// 앱 전용 세션 — 웹뷰가 없는 공유 확장이 서버를 부를 때 쓴다(결정 기록 0025).
// 웹 세션(웹뷰의 httpOnly 쿠키)과 따로 둔 두 번째 로그인 묶음이라, 재발급해도 웹 세션의 토큰은 바뀌지 않는다.
// 토큰은 앱과 확장이 같이 읽는 키체인에만 두고 웹(JS 브리지)으로 넘기지 않는다.

/** 키체인 항목 이름 */
const SESSION_KEY = 'app-session';

// 두 옵션은 iOS 에서만 쓰인다. 안드로이드는 공유 시트가 앱과 같은 프로세스라 묶음이 필요 없고,
// expo-secure-store 가 Android Keystore 로 암호화해 앱 저장소에 둔다(백업 제외는 app.json 의 expo-secure-store 플러그인 기본값).
const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  // 앱과 공유 확장이 같이 읽는 키체인 묶음 — 두 타깃의 권한 파일에 달린 App Group 이다(키체인 공유 묶음으로도 쓸 수 있다).
  // 빌드 종류(dev · 운영)마다 달라 `app.config.ts` 가 정한 값을 `app-variant.ts` 에서 받는다
  accessGroup: APP_GROUP,
  // 기기를 잠그면 읽지 않고(확장은 잠금이 풀린 뒤에만 뜬다), 백업으로 다른 기기에 옮기지 않는다
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const AUTH_API = {
  shareSession: '/auth/share-session',
  reissue: '/auth/reissue',
  logout: '/auth/logout',
} as const;

/** 키체인에 든 그대로 — iOS 에서는 앱을 지우기 전 것일 수 있다. 서버를 부르는 데 쓸 세션은 `readAppSession` 으로 읽는다 */
async function readKeychainSession(): Promise<AppSession | null> {
  return parseStoredSession(
    await SecureStore.getItemAsync(SESSION_KEY, STORE_OPTIONS),
  );
}

/**
 * 쓸 수 있는 앱 세션. 지금 깔린 앱이 저장한 것이 아니면 없는 것으로 본다 —
 * iOS 키체인은 앱을 지워도 남아, 다시 깔고 앱을 열기 전에 공유하면 예전 계정에 담긴다(#407).
 */
export async function readAppSession(): Promise<AppSession | null> {
  return hasInstallMark() ? readKeychainSession() : null;
}

/**
 * 새 토큰 쌍을 앱 세션으로 둔다. 설치 표시는 키체인에 쓴 뒤에 남긴다 —
 * 먼저 남기면 키체인에 쓰지 못했을 때 앱을 지우기 전 세션이 되살아난다.
 */
async function saveAppSession(session: AppSession): Promise<void> {
  await SecureStore.setItemAsync(
    SESSION_KEY,
    JSON.stringify(session),
    STORE_OPTIONS,
  );
  leaveInstallMark();
}

export async function clearAppSession(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY, STORE_OPTIONS);
}

/** 재발급(A-2)을 부른다. 서버가 그 토큰을 거절하면(401) null, 연결 끊김 등은 그 오류를 던진다 */
async function requestReissue(
  refreshToken: string,
): Promise<AppSession | null> {
  try {
    return await request('POST', AUTH_API.reissue, reissueSchema, {
      body: { refreshToken },
      accessToken: null,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/**
 * 리프레시 토큰으로 새 토큰 쌍을 받아 **먼저 키체인에 쓰고** 액세스 토큰을 돌려준다.
 * 쓴 리프레시 토큰은 서버에서 폐기되고, 30초가 지나 다시 보내면 탈취로 보고 이 로그인 묶음을 지운다(A-2).
 * 그래서 받은 쌍을 쓰기 전에 저장한다 — 저장하기 전에 확장이 닫히면 다음에 옛 토큰을 보내게 된다.
 * 서버가 거절하면 키체인을 비우고 `AppSessionEndedError` 를 던진다.
 *
 * 답을 기다리는 동안 앱에서 로그아웃하거나 계정을 바꿨을 수 있다. iOS 공유 시트는 앱과 다른 프로세스라 알릴 길이 없어,
 * 저장하기 직전에 키체인의 세션이 보낼 때 것 그대로인지 본다. 다르면 늦게 온 답(거절도)을 버린다 —
 * 앞 계정의 세션이 되살아나거나 새 계정의 세션을 덮고 지우지 않게(서버 스펙 A-9 "앱이 지킬 것").
 */
async function reissue(refreshToken: string): Promise<string> {
  const next = await requestReissue(refreshToken);
  const stored = await readAppSession();
  if (stored === null) throw new AppSessionEndedError('missing');
  if (stored.refreshToken !== refreshToken) return stored.accessToken;
  if (next === null) {
    await clearAppSession();
    throw new AppSessionEndedError('rejected');
  }
  await saveAppSession(next);
  return next.accessToken;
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
    // 그사이 계정이 바뀌었으면 새 계정의 세션은 남긴다
    const stored = await readAppSession();
    if (stored !== null && stored.accessToken === freshToken)
      await clearAppSession();
    throw new AppSessionEndedError('rejected');
  }
}

/** 서버에서 이 세션을 지운다(A-3). 실패해도 할 일이 없다 — 이 기기는 이미 버렸고, 서버에 남은 토큰은 쓰지 않으면 14일 뒤 끝난다 */
async function revoke({ refreshToken }: AppSession): Promise<void> {
  try {
    await request('POST', AUTH_API.logout, logoutSchema, {
      body: { refreshToken },
      accessToken: null,
    });
  } catch {
    // 알릴 화면이 없다(로그아웃 뒤 정리)
  }
}

/**
 * 웹 로그인의 리프레시 토큰으로 같은 회원의 앱 세션을 받아 키체인에 둔다(A-9, 결정 기록 0025 "받기").
 * 서버는 보낸 토큰을 폐기하지 않고 새 로그인 묶음을 준다 — 그 뒤로 웹과 앱은 저마다 재발급한다.
 * 저장하기 직전에 `isSameLogin` 을 본다. 거짓이면 기다리는 동안 로그아웃했거나 계정이 바뀐 것이라 저장하지 않고 버린다.
 */
export async function startAppSession(
  webRefreshToken: string,
  isSameLogin: () => boolean,
): Promise<void> {
  const session = await request(
    'POST',
    AUTH_API.shareSession,
    shareSessionSchema,
    { body: { refreshToken: webRefreshToken }, accessToken: null },
  );
  if (isSameLogin()) await saveAppSession(session);
  else await revoke(session);
}

/**
 * 앱 세션을 재발급해 둔다 — 아직 쓸 수 있는 세션인지 드러나고, 남은 기간(14일)도 다시 센다.
 * 서버가 거절하면(폐기된 토큰만 남았거나 지워졌다) 키체인을 비우고 `AppSessionEndedError` 를 던진다.
 */
export async function renewAppSession(): Promise<void> {
  await refreshAccessToken(null);
}

/**
 * 앱 세션을 끝낸다 — 키체인을 먼저 비우고 서버에서도 지운다(A-3).
 * 서버의 답은 기다리지 않는다. 알리지 못해도 이 기기에서는 이미 끝났고, 이어지는 새 로그인이 이것을 기다리지 않게 한다.
 * 앱을 지우기 전 세션도 끝낸다 — 다시 깐 앱을 처음 열 때가 서버에서 그것을 지울 유일한 때다.
 */
export async function endAppSession(): Promise<void> {
  const session = await readKeychainSession();
  await clearAppSession();
  if (session !== null) void revoke(session);
}
