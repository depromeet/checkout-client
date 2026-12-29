import { z } from 'zod';

import { reissueSchema } from '@/lib/app-session/api/reissue.schema';

/** 키체인에 두는 앱 세션 — 로그인(A-1) · 재발급(A-2)이 주는 토큰 네 필드 그대로 */
export const appSessionSchema = reissueSchema;

export type AppSession = z.infer<typeof appSessionSchema>;

/** 액세스 토큰을 만료 이만큼 전부터 재발급한다 — 보내는 사이에 만료돼 401 을 한 번 더 받지 않게 */
export const ACCESS_TOKEN_EXPIRY_MARGIN_MS = 60_000;

/** 키체인에서 읽은 글자를 세션으로 — 없거나 모양이 다르면(옛 버전이 쓴 값 등) null 로 보고 새로 받게 한다 */
export function parseStoredSession(raw: string | null): AppSession | null {
  if (raw === null) return null;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = appSessionSchema.safeParse(json);
  return parsed.success ? parsed.data : null;
}

/**
 * 액세스 토큰을 쓰기 전에 재발급할지. 확장은 가끔 열려 열 때마다 토큰(30분)이 거의 늘 만료돼 있다 —
 * 401 을 받고 나서 재발급하면 왕복이 한 번 더 들어 시트가 늦게 뜬다.
 * 만료 시각을 읽지 못하면 재발급한다(한 번 더 부를 뿐 틀리지 않는다).
 */
export function needsReissue(session: AppSession, now: number): boolean {
  const expiresAt = Date.parse(session.accessTokenExpiresAt);
  if (Number.isNaN(expiresAt)) return true;
  return expiresAt - ACCESS_TOKEN_EXPIRY_MARGIN_MS <= now;
}

/**
 * 리프레시 토큰(14일)이 끝났나 — 끝났으면 서버에 보내 봐야 401 이라 보내지 않는다.
 * 만료 시각을 읽지 못하면 끝나지 않은 것으로 보고 서버에 판단을 맡긴다.
 */
export function isRefreshExpired(session: AppSession, now: number): boolean {
  return Date.parse(session.refreshTokenExpiresAt) <= now;
}
