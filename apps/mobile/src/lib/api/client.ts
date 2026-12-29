import { z } from 'zod';

import { ApiError } from '@/lib/api/api-error';
import { getApiUrl } from '@/lib/api/config';

// 앱이 서버 API 를 부르는 곳 — 주소 조립 · 시간 제한 · 응답 봉투 벗기기 · 실패 갈래를 한 곳에서 한다(웹 `src/lib/api/client.ts` 와 같은 일).
// 토큰을 싣고 401 이면 재발급하는 일은 앱 세션(`@/lib/app-session/app-session`)이 이 함수를 감싸서 한다.

export type Method = 'GET' | 'POST';

export interface RequestOptions {
  /** JSON 으로 보낼 본문. 없으면 null */
  body: unknown;
  /** `Authorization: Bearer` 로 실을 액세스 토큰. 로그인 없이 부르는 API(재발급 · 로그아웃)는 null */
  accessToken: string | null;
}

/** 응답을 기다릴 최대 시간 — 웹과 같다 */
const TIMEOUT_MS = 10_000;

// 서버 성공 응답: { "data": ... } — 봉투를 벗겨 안의 값만 돌려준다
const envelopeSchema = z.object({ data: z.unknown() });

const API_BASE_PATH = '/api/v1/';

/** RN 의 `URL` 은 상대 주소 풀기 등이 빠져 있어 문자열로 잇는다 */
function buildUrl(path: string) {
  return `${getApiUrl()}${API_BASE_PATH}${path.replace(/^\/+/, '')}`;
}

/** 빈 본문은 null, JSON 이 아니면 글자 그대로(그러면 스키마 검사에서 계약 불일치로 잡힌다) */
function parseBody(text: string): unknown {
  if (text === '') return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function buildHeaders(body: unknown, accessToken: string | null) {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (accessToken !== null) headers.Authorization = `Bearer ${accessToken}`;
  return headers;
}

async function send(
  method: Method,
  url: string,
  { body, accessToken }: RequestOptions,
) {
  // Hermes 에는 DOMException · AbortSignal.timeout 이 없을 수 있어 시간 초과를 직접 표시한다
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method,
      headers: buildHeaders(body, accessToken),
      body: body === null ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const parsedBody = parseBody(await response.text());
    if (!response.ok)
      throw ApiError.fromResponse(response.status, parsedBody, url);
    return { status: response.status, body: parsedBody };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw ApiError.fromNetwork(error, url, timedOut);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 서버 API 를 한 번 부른다. 응답 스키마를 꼭 넘긴다 — 받은 응답을 계약대로 검사하고, 타입도 거기서 나온다(C-51).
 * 실패는 `ApiError` 로 던진다. 401 이어도 다시 보내지 않는다 — 재발급은 앱 세션이 한다.
 */
export async function request<T extends z.ZodType>(
  method: Method,
  path: string,
  schema: T,
  options: RequestOptions,
): Promise<z.infer<T>> {
  const url = buildUrl(path);
  const raw = await send(method, url, options);

  // 본문 없는 성공(204 등)은 { data: null } 로 보고 스키마(z.null())로 확인한다
  const envelope = envelopeSchema.safeParse(raw.body ?? { data: null });
  if (!envelope.success)
    throw ApiError.fromValidation(envelope.error, url, raw.status);
  const parsed = schema.safeParse(envelope.data.data);
  if (!parsed.success)
    throw ApiError.fromValidation(parsed.error, url, raw.status);
  return parsed.data;
}
