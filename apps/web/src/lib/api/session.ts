import { z } from 'zod';

import { clearAccessToken, setAccessToken } from '@/lib/api/access-token';
import { ApiError } from '@/lib/api/api-error';
import { AUTH_ROUTES, toLoginPath } from '@/lib/api/session-routes';
import { ROUTES } from '@/lib/routes';

/** `/auth/refresh` 성공 응답. 리프레시 토큰은 httpOnly 쿠키라 본문에 없다 */
export const refreshResultSchema = z.object({
  data: z.object({ accessToken: z.string().min(1) }),
});

export type RefreshResult = z.infer<typeof refreshResultSchema>;

// 재발급 · 로그아웃이 응답 없이 멈추면 그동안 401 을 받은 요청이 모두 기다린다 — API 클라이언트 기본값과 같게 끊는다
const SESSION_REQUEST_TIMEOUT_MS = 10_000;

// 동시에 여러 요청이 401 을 받아도 재발급은 한 번만 한다 — 리프레시 토큰은 쓸 때마다 바뀌어서,
// 같은 토큰으로 두 번 부르면 늦은 쪽은 이미 폐기된 토큰을 보낸다.
// 모듈 전역이지만 C-27 예외다 — 화면 · 서버 상태가 아니라 브라우저 탭 하나의 재발급 요청이고, 뮤테이션이 아닌 API 클라이언트 안에서 부른다
let refreshing: Promise<string | null> | null = null;

/**
 * 리프레시 쿠키로 새 액세스 토큰을 받아 저장한다. 로그인이 끝났으면(쿠키 없음 · 만료 · 폐기) null.
 * 응답을 못 받는 등 로그인 여부를 모르는 실패는 ApiError 로 던진다 — 그때 로그아웃시키지 않는다.
 * 재발급은 `/auth/refresh`(같은 출처의 Next 라우트)라 서버 API 클라이언트를 거치지 않는다.
 */
export function refreshAccessToken(): Promise<string | null> {
  refreshing ??= requestRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function requestRefresh(): Promise<string | null> {
  const url = AUTH_ROUTES.refresh;
  let response: Response;
  try {
    // 서버 API 가 아니라 우리 Next 라우트라 api 클라이언트(C-52)를 쓰지 않는다.
    // 재발급은 끊지 않는다 — 서버가 토큰을 바꾼 뒤 응답을 못 받으면 쿠키에 옛 토큰이 남아, 유예(30초)가 지나 쓰면
    // 탈취로 판정돼 로그아웃된다(#300). 탭을 닫아도 끝까지 받도록 keepalive, 시간 제한은 기다림만 끝낸다
    response = await giveUpAfter(
      fetch(url, { method: 'POST', keepalive: true }),
      SESSION_REQUEST_TIMEOUT_MS,
    );
  } catch (error) {
    throw ApiError.fromNetwork(error, url);
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.status === 401) {
    clearAccessToken();
    return null;
  }
  if (!response.ok) throw ApiError.fromResponse(response.status, body, url);
  const parsed = refreshResultSchema.safeParse(body);
  if (!parsed.success)
    throw ApiError.fromValidation(parsed.error, url, response.status);
  setAccessToken(parsed.data.data.accessToken);
  return parsed.data.data.accessToken;
}

/** `ms` 가 지나면 시간 초과로 끝낸다 — 요청은 끊지 않아, 늦게 온 응답도 브라우저가 받는다(쿠키) */
function giveUpAfter<T>(request: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new DOMException('응답 시간 초과', 'TimeoutError')),
      ms,
    );
    request.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** 로그인이 끝났다 — 남은 토큰을 지우고 로그인 화면으로 보낸다. 로그인 뒤 지금 보던 곳으로 돌아온다 */
export function expireSession() {
  clearAccessToken();
  const { pathname, search } = window.location;
  window.location.assign(toLoginPath(`${pathname}${search}`));
}

/** 로그인 여부를 다시 묻는 시간 — 그동안 로그인 화면 대신 로딩을 보이므로 짧게 끊는다 */
const SIGNED_IN_CHECK_TIMEOUT_MS = 3_000;

/**
 * 지금 로그인돼 있나. 로그인됨 표시 쿠키는 httpOnly 라 화면이 못 읽어서, 로그인 화면 주소를 다시 요청해 proxy 가 다른 곳으로 보내는지로 안다.
 * 모르면(응답 없음 · 시간 초과) false — 부르는 쪽은 로그인 화면을 그대로 보인다.
 */
export async function isSignedIn(): Promise<boolean> {
  try {
    // 서버 API 가 아니라 우리 Next 화면이라 api 클라이언트(C-52)를 쓰지 않는다
    const response = await fetch(ROUTES.login, {
      method: 'HEAD',
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(SIGNED_IN_CHECK_TIMEOUT_MS),
    });
    return response.type === 'opaqueredirect';
  } catch {
    return false;
  }
}

/**
 * 이 기기의 로그인을 지운다 — 리프레시 쿠키를 지우고(서버에도 알림) 액세스 토큰을 지운다. 화면은 옮기지 않는다.
 * 실패하면 ApiError 를 던진다. 액세스 토큰은 실패해도 지운다.
 */
export async function clearSession() {
  const url = AUTH_ROUTES.logout;
  try {
    // 서버 API 가 아니라 우리 Next 라우트라 api 클라이언트(C-52)를 쓰지 않는다
    const response = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(SESSION_REQUEST_TIMEOUT_MS),
    });
    if (!response.ok)
      throw ApiError.fromResponse(
        response.status,
        await response.json().catch(() => null),
        url,
      );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw ApiError.fromNetwork(error, url);
  } finally {
    clearAccessToken();
  }
}
