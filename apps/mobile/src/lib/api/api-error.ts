import { z } from 'zod';

/**
 * - `http`: 서버가 실패로 응답했다(서버의 `code` 가 있다)
 * - `network`: 응답을 못 받았다(연결 끊김 등)
 * - `timeout`: 정해진 시간 안에 응답이 없었다
 * - `validation`: 응답이 계약(스키마)과 다르다
 *
 * 웹 `apps/web/src/lib/api/api-error.ts` 와 같은 갈래다. 앱은 화면이 갈래(`kind` · `code`)로 문구를 고르므로 메시지는 두지 않는다.
 */
export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'validation';

// 서버 실패 응답: { "code": "ITEM_NOT_FOUND", "message": "..." }
const errorBodySchema = z.object({
  code: z.string(),
  message: z.string(),
});

interface ApiErrorInit {
  kind: ApiErrorKind;
  url: string;
  status: number | null;
  code: string | null;
  cause?: unknown;
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly url: string;
  /** HTTP 상태. 응답을 못 받았으면 null */
  readonly status: number | null;
  /** 서버가 준 에러 코드(예: `ITEM_INVALID_URL`). 서버 응답이 아니면 null */
  readonly code: string | null;

  constructor({ kind, url, status, code, cause }: ApiErrorInit) {
    super(`[${kind}] ${url}${status === null ? '' : ` ${status}`}`, { cause });
    this.name = 'ApiError';
    this.kind = kind;
    this.url = url;
    this.status = status;
    this.code = code;
  }

  static fromResponse(status: number, body: unknown, url: string) {
    const parsed = errorBodySchema.safeParse(body);
    return new ApiError({
      kind: 'http',
      url,
      status,
      code: parsed.success ? parsed.data.code : null,
    });
  }

  static fromNetwork(error: unknown, url: string, timedOut: boolean) {
    return new ApiError({
      kind: timedOut ? 'timeout' : 'network',
      url,
      status: null,
      code: null,
      cause: error,
    });
  }

  static fromValidation(error: z.ZodError, url: string, status: number) {
    // 계약과 다른 응답은 재현이 어렵다 — 어느 API 의 어느 필드인지 남긴다
    console.error(
      `[응답 계약 불일치] ${url}\n` +
        error.issues
          .map(
            (issue) =>
              `- ${issue.path.join('.') || '(전체)'}: ${issue.message}`,
          )
          .join('\n'),
    );
    return new ApiError({
      kind: 'validation',
      url,
      status,
      code: null,
      cause: error,
    });
  }
}
