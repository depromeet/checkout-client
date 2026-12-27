import { z } from 'zod';

import { getAccessToken } from '@/lib/api/access-token';
import { ApiError, SessionExpiredError } from '@/lib/api/api-error';
import {
  clearSession,
  expireSession,
  refreshAccessToken,
} from '@/lib/api/session';
import { AUTH_ROUTES } from '@/lib/api/session-routes';
import { getApiUrl } from '@/lib/env';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  /** 주소 뒤 `?` 쿼리. 값이 null·undefined 인 키는 빠지고, 배열은 같은 키로 여러 번 붙는다 */
  query?: Record<string, QueryValue | QueryValue[]>;
  /** JSON 으로 보낼 본문. 파일을 올릴 때는 `FormData` 를 그대로 넘긴다 */
  body?: unknown;
  /** React Query 의 `signal` 을 넘기면 화면을 떠날 때 요청도 멈춘다 */
  signal?: AbortSignal;
  /** 응답을 기다릴 최대 시간(ms) */
  timeoutMs?: number;
  /** 참이면 페이지를 떠나도 요청을 끝까지 보낸다 — 새 탭을 연 뒤 보내는 기록용 요청 */
  keepalive?: boolean;
}

const DEFAULT_TIMEOUT_MS = 10_000;

// 서버 성공 응답: { "data": ... } — 봉투를 벗겨 안의 값만 돌려준다
const envelopeSchema = z.object({ data: z.unknown() });

const API_BASE_PATH = '/api/v1/';

/**
 * 브라우저는 같은 출처의 `/api/v1/` 로 부르고 Next rewrites 가 서버로 넘긴다(서버에 CORS 불필요).
 * Next 서버(라우트 핸들러)는 서버 API 로 바로 부른다.
 */
function apiBaseUrl() {
  const origin =
    typeof window === 'undefined' ? getApiUrl() : window.location.origin;
  return new URL(API_BASE_PATH, origin).toString();
}

function buildUrl(path: string, query: RequestOptions['query']) {
  const url = new URL(path.replace(/^\//, ''), apiBaseUrl());
  for (const [key, value] of Object.entries(query ?? {})) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== null && item !== undefined)
        url.searchParams.append(key, String(item));
    }
  }
  return url.toString();
}

/**
 * 호출한 쪽의 취소와 시간 초과를 하나로 묶는다.
 * `AbortSignal.any` 는 iOS 17.4 부터라 앱 최소 지원(iOS 16.4) 웹뷰에서 없을 수 있어 직접 묶는다.
 */
function withTimeout(signal: AbortSignal | undefined, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new DOMException('응답 시간 초과', 'TimeoutError')),
    timeoutMs,
  );
  if (signal === undefined)
    return { signal: controller.signal, cleanup: () => clearTimeout(timer) };

  const abortByCaller = () => controller.abort(signal.reason);
  if (signal.aborted) abortByCaller();
  signal.addEventListener('abort', abortByCaller, { once: true });
  const cleanup = () => {
    clearTimeout(timer);
    signal.removeEventListener('abort', abortByCaller);
  };
  return { signal: controller.signal, cleanup };
}

interface RawResponse {
  status: number;
  body: unknown;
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
  const headers: Record<string, string> = {};
  // FormData 는 칸을 나누는 값(boundary)까지 브라우저가 정해 직접 적지 않는다
  if (body !== undefined && !(body instanceof FormData))
    headers['Content-Type'] = 'application/json';
  if (accessToken !== null) headers.Authorization = `Bearer ${accessToken}`;
  return headers;
}

function toRequestBody(body: unknown) {
  if (body === undefined) return undefined;
  return body instanceof FormData ? body : JSON.stringify(body);
}

async function send(
  method: Method,
  url: string,
  { body, signal, timeoutMs = DEFAULT_TIMEOUT_MS, keepalive }: RequestOptions,
  accessToken: string | null,
): Promise<RawResponse> {
  const timeout = withTimeout(signal, timeoutMs);
  try {
    const response = await fetch(url, {
      method,
      headers: buildHeaders(body, accessToken),
      body: toRequestBody(body),
      signal: timeout.signal,
      keepalive,
    });
    const parsedBody = parseBody(await response.text());
    if (!response.ok)
      throw ApiError.fromResponse(response.status, parsedBody, url);
    return { status: response.status, body: parsedBody };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw ApiError.fromNetwork(error, url);
  } finally {
    timeout.cleanup();
  }
}

/**
 * 재발급은 됐는데 다시 보낸 요청도 401 이다 — 드물게, 그 사이 다른 기기에서 탈퇴가 확정됐거나 서명 키를 바꾸는 배포 중일 때.
 * 쿠키까지 지워 다시 로그인하게 한다. `expireSession` 만 부르면 로그인 상태 표시 쿠키(#66)가 남아
 * proxy 가 로그인 화면에서 원래 화면으로 되돌려 보내고, 또 401 이 나 둘 사이를 맴돈다.
 * 쿠키를 지우지 못하면(연결 끊김 등) 화면을 옮기지 않고 그 401 을 그대로 던진다 — 화면이 실패로 알린다.
 */
async function endSessionAfterRetry(error: ApiError): Promise<never> {
  try {
    await clearSession();
  } catch {
    throw error;
  }
  expireSession();
  throw new SessionExpiredError(error);
}

/**
 * 재발급한 토큰으로 보낸다(동시에 여러 요청이 와도 재발급은 하나).
 * 재발급할 수 없으면(로그인이 끝남) 로그인 화면으로 보내고 `SessionExpiredError` 를 던진다 — `unauthorized` 는 그 원인,
 * 토큰 없이 먼저 재발급했으면 재발급의 401 이다.
 * 다시 보낸 요청도 401 이면 쿠키까지 지우고 로그인 화면으로 보낸다(`endSessionAfterRetry`, #67).
 */
async function sendWithRefreshedToken(
  method: Method,
  url: string,
  options: RequestOptions,
  unauthorized: ApiError | null,
): Promise<RawResponse> {
  const accessToken = await refreshAccessToken();
  if (accessToken === null) {
    expireSession();
    throw new SessionExpiredError(
      unauthorized ?? ApiError.fromResponse(401, null, AUTH_ROUTES.refresh),
    );
  }
  try {
    return await send(method, url, options, accessToken);
  } catch (retryError) {
    if (!(retryError instanceof ApiError) || retryError.status !== 401)
      throw retryError;
    return endSessionAfterRetry(retryError);
  }
}

/**
 * 브라우저에서는 액세스 토큰을 싣고, 401 이면 재발급한 토큰으로 한 번 다시 보낸다.
 * 토큰이 없으면 보내기 전에 재발급부터 한다 — 브라우저가 부르는 서버 API 는 모두 토큰이 있어야 해 토큰 없이 보내면 401 이 정해져 있다.
 * 로그인 직후(콜백은 리프레시 쿠키만 심는다, 결정 기록 0011) · 저장소가 막힌 때 첫 조회가 401 로 한 번 헛돌지 않게 한다(#354).
 * Next 서버에서는 토큰이 없다 — 인증 라우트가 서버의 로그인 · 재발급 API 를 부를 때만 쓴다.
 */
async function sendWithAuth(
  method: Method,
  url: string,
  options: RequestOptions,
): Promise<RawResponse> {
  if (typeof window === 'undefined') return send(method, url, options, null);
  const storedToken = getAccessToken();
  if (storedToken === null)
    return sendWithRefreshedToken(method, url, options, null);
  try {
    return await send(method, url, options, storedToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    return sendWithRefreshedToken(method, url, options, error);
  }
}

async function request<T extends z.ZodType>(
  method: Method,
  path: string,
  schema: T,
  options: RequestOptions = {},
): Promise<z.infer<T>> {
  const url = buildUrl(path, options.query);
  // 연타 · 중복 제출은 여기서 합치지 않는다 — 뮤테이션 훅(useSingleFlightMutation)이 진행 중인 같은 요청을 거른다
  const raw = await sendWithAuth(method, url, options);

  // 본문 없는 성공(204 등)은 { data: null } 로 보고 스키마(z.null())로 확인한다
  const envelope = envelopeSchema.safeParse(raw.body ?? { data: null });
  if (!envelope.success)
    throw ApiError.fromValidation(envelope.error, url, raw.status);
  const parsed = schema.safeParse(envelope.data.data);
  if (!parsed.success)
    throw ApiError.fromValidation(parsed.error, url, raw.status);
  return parsed.data;
}

/**
 * 서버 API 는 이것으로만 부른다. 응답 스키마를 꼭 넘긴다 — 받은 응답을 계약대로 검사하고, 타입도 거기서 나온다.
 *
 * @example
 * queryFn: ({ signal }) => api.get(`/items/${itemId}`, itemSchema, { signal })
 */
export const api = {
  get: <T extends z.ZodType>(
    path: string,
    schema: T,
    options?: RequestOptions,
  ) => request('GET', path, schema, options),
  post: <T extends z.ZodType>(
    path: string,
    schema: T,
    options?: RequestOptions,
  ) => request('POST', path, schema, options),
  put: <T extends z.ZodType>(
    path: string,
    schema: T,
    options?: RequestOptions,
  ) => request('PUT', path, schema, options),
  patch: <T extends z.ZodType>(
    path: string,
    schema: T,
    options?: RequestOptions,
  ) => request('PATCH', path, schema, options),
  delete: <T extends z.ZodType>(
    path: string,
    schema: T,
    options?: RequestOptions,
  ) => request('DELETE', path, schema, options),
};
