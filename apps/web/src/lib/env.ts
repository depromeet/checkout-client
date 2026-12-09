import { z } from 'zod';

// 환경 변수는 여기서만 읽는다 — 코드 곳곳에서 `process.env` 를 읽으면 이름 오타·빈 값이 실행 중에야 드러난다.
// 처음 쓸 때 검사한다(모듈을 불러오는 순간 검사하면 그 값을 안 쓰는 빌드·테스트까지 값이 있어야 한다).
// 아래 값은 모두 `NEXT_PUBLIC_` 이 아니라 Next 서버(라우트 핸들러 · 설정)에서만 읽힌다 — 브라우저 코드에는 없다.

/** 서버 API 주소(예: `http://localhost:8080`). 브라우저는 이 주소를 모른다 — `/api/v1/*` 를 Next 가 넘긴다 */
const apiUrlSchema = z.url();
/** 카카오 REST API 키 — 인가 화면 주소의 `client_id` */
const kakaoRestApiKeySchema = z.string().min(1);
/** GTM 컨테이너 ID(`GTM-` 로 시작) — 운영 배포에만 넣는다 */
const gtmIdSchema = z.string().startsWith('GTM-');

let cachedApiUrl: string | undefined;
let cachedKakaoRestApiKey: string | undefined;

export function getApiUrl(): string {
  cachedApiUrl ??= apiUrlSchema.parse(process.env.API_URL);
  return cachedApiUrl;
}

export function getKakaoRestApiKey(): string {
  cachedKakaoRestApiKey ??= kakaoRestApiKeySchema.parse(
    process.env.KAKAO_REST_API_KEY,
  );
  return cachedKakaoRestApiKey;
}

/**
 * `next.config.ts` 의 rewrites 가 빌드 때 쓰는 서버 API 주소.
 * CI 빌드처럼 값이 없으면 null — rewrites 를 걸지 않아 API 호출이 404 로 드러난다.
 */
export function getApiUrlForRewrites(): string | null {
  const parsed = apiUrlSchema.safeParse(process.env.API_URL);
  return parsed.success ? parsed.data : null;
}

/**
 * GTM 컨테이너 ID. 운영 배포(Vercel `VERCEL_ENV=production`)일 때만 돌려준다.
 * 로컬 · dev · PR 미리보기는 null — 운영 통계에 개발 트래픽이 섞이지 않게 GTM 을 싣지 않는다.
 * 운영인데 값이 없거나 모양이 틀리면 빌드에서 멈춘다(통계가 조용히 빠지지 않게).
 */
export function getGtmId(): string | null {
  if (process.env.VERCEL_ENV !== 'production') return null;
  return gtmIdSchema.parse(process.env.GTM_ID);
}
