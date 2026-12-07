import { z } from 'zod';

import { getAccessToken } from '@/lib/api/access-token';
import { ApiError } from '@/lib/api/api-error';
import { expireSession, refreshAccessToken } from '@/lib/api/session';
import { getApiUrl } from '@/lib/env';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  /** 주소 뒤 `?` 쿼리. 값이 null·undefined 인 키는 빠지고, 배열은 같은 키로 여러 번 붙는다 */
  query?: Record<string, QueryValue | QueryValue[]>;
  /** JSON 으로 보낼 본문 */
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

// 진행 중인 똑같은 변경 요청(연타·중복 제출)은 네트워크로 한 번만 보내고 결과를 나눠 쓴다.
// 끝나면 바로 지워서, 시간상 겹친 것만 합친다. 조회(GET)는 React Query 가 이미 합친다.
const inFlight = new Map<string, Promise<RawResponse>>();

interface RawResponse {
  status: number;
  body: unknown;
}

// 실제로 같은 HTTP 요청만 같은 키가 된다: 본문 생략과 `null` 본문, 시간 제한이 다른 호출은 갈린다
function dedupeKey(method: Method, url: string, options: RequestOptions) {
  const body = options.body === undefined ? '-' : JSON.stringify(options.body);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  return `${method} ${url} ${timeoutMs} ${body}`;
}

function dedupe(key: string, send: () => Promise<RawResponse>) {
  const existing = inFlight.get(key);
  if (existing) return existing;
  const promise = send().finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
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
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken !== null) headers.Authorization = `Bearer ${accessToken}`;
  return headers;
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
      body: body === undefined ? undefined : JSON.stringify(body),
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
 * 브라우저에서는 액세스 토큰을 싣고, 401 이면 재발급을 한 번 한 뒤(동시에 여러 401 이 와도 재발급은 하나) 다시 보낸다.
 * 재발급할 수 없으면(로그인이 끝남) 로그인 화면으로 보낸다. 다시 보낸 요청의 401 은 그대로 던진다.
 * Next 서버에서는 토큰이 없다 — 인증 라우트가 서버의 로그인 · 재발급 API 를 부를 때만 쓴다.
 */
async function sendWithAuth(
  method: Method,
  url: string,
  options: RequestOptions,
): Promise<RawResponse> {
  if (typeof window === 'undefined') return send(method, url, options, null);
  try {
    return await send(method, url, options, getAccessToken());
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    const accessToken = await refreshAccessToken();
    if (accessToken === null) {
      expireSession();
      throw error;
    }
    return send(method, url, options, accessToken);
  }
}

async function request<T extends z.ZodType>(
  method: Method,
  path: string,
  schema: T,
  options: RequestOptions = {},
): Promise<z.infer<T>> {
  const url = buildUrl(path, options.query);
  // 합치지 않는 경우:
  // - 서버: 한 프로세스를 모든 사용자가 같이 써서, 다른 사용자의 같은 요청끼리 합쳐진다
  // - 취소 신호를 따로 넘긴 호출: 수명이 달라 한쪽 취소가 다른 쪽까지 끊는다
  const raw =
    method === 'GET' || typeof window === 'undefined' || options.signal
      ? await sendWithAuth(method, url, options)
      : await dedupe(dedupeKey(method, url, options), () =>
          sendWithAuth(method, url, options),
        );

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
