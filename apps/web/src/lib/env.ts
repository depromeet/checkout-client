import { z } from 'zod';

// 환경 변수는 여기서만 읽는다 — 코드 곳곳에서 `process.env` 를 읽으면 이름 오타·빈 값이 실행 중에야 드러난다.
// 처음 쓸 때 검사한다(모듈을 불러오는 순간 검사하면 그 값을 안 쓰는 빌드·테스트까지 값이 있어야 한다).
// 아래 값은 모두 `NEXT_PUBLIC_` 이 아니라 Next 서버(라우트 핸들러 · 설정)에서만 읽힌다 — 브라우저 코드에는 없다.

/** 서버 API 주소(예: `http://localhost:8080`). 브라우저는 이 주소를 모른다 — `/api/v1/*` 를 Next 가 넘긴다 */
const apiUrlSchema = z.url();
/** 카카오 REST API 키 — 인가 화면 주소의 `client_id` */
const kakaoRestApiKeySchema = z.string().min(1);
/**
 * 카카오 JavaScript 키 — 앱 웹뷰의 카카오톡 로그인(카카오 JS SDK)에 쓴다(결정 기록 0024).
 * 브라우저에 그대로 실리는 공개용 키지만, dev · 운영 앱이 달라 빌드에 박지 않고 서버가 로그인을 시작할 때 내려 준다.
 */
const kakaoJavascriptKeySchema = z.string().min(1);
/**
 * 애플 로그인의 웹 client_id — 그 환경의 Services ID(앱의 Bundle ID 가 아니다). 인가 화면 주소의 `client_id`.
 * dev · 운영이 달라 배포 환경마다 넣는다. 서버의 `APPLE_WEB_CLIENT_ID` 와 같은 값이어야 서버가 코드를 바꿀 수 있다.
 */
const appleClientIdSchema = z.string().min(1);
/** GTM 컨테이너 ID(`GTM-` 로 시작) — 운영 배포에만 넣는다 */
const gtmIdSchema = z.string().startsWith('GTM-');

let cachedApiUrl: string | undefined;
let cachedKakaoRestApiKey: string | undefined;
let cachedAppleClientId: string | undefined;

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
 * 카카오 JavaScript 키. 없으면 null — 키를 넣기 전 배포에서도 앱 웹뷰는 지금 링크 방식으로 로그인한다(결정 기록 0024).
 * 다른 값과 달리 붙잡아 두지 않고 부를 때마다 읽는다 — 없을 수 있는 값이라 기억해 둘 이유가 없고, 로그인을 시작할 때만 불린다.
 */
export function getKakaoJavascriptKey(): string | null {
  return (
    kakaoJavascriptKeySchema.safeParse(process.env.KAKAO_JAVASCRIPT_KEY).data ??
    null
  );
}

export function getAppleClientId(): string {
  cachedAppleClientId ??= appleClientIdSchema.parse(
    process.env.APPLE_CLIENT_ID,
  );
  return cachedAppleClientId;
}

/**
 * 브라우저(웹)에서도 애플 로그인을 여나 — 운영 배포는 약관 시행일까지 닫아 둔다(#405).
 * 심사받는 새 앱에서는 이 값과 상관없이 보인다(`canUseAppleLogin`). 시행일에 이 함수와 쓰는 곳을 지운다.
 */
export function isAppleLoginOpenOnWeb(): boolean {
  return process.env.VERCEL_ENV !== 'production';
}

/**
 * `next.config.ts` 의 rewrites 가 빌드 때 쓰는 서버 API 주소.
 * CI 빌드처럼 값이 없으면 null — rewrites 를 걸지 않아 API 호출이 404 로 드러난다.
 */
export function getApiUrlForRewrites(): string | null {
  const parsed = apiUrlSchema.safeParse(process.env.API_URL);
  return parsed.success ? parsed.data : null;
}

/** 운영 배포(Vercel `VERCEL_ENV=production`)인지. 로컬 · dev · PR 미리보기는 거짓이다 */
export function isProductionDeploy(): boolean {
  return process.env.VERCEL_ENV === 'production';
}

/**
 * GTM 컨테이너 ID. 운영 배포(`isProductionDeploy`)일 때만 돌려준다.
 * 로컬 · dev · PR 미리보기는 null — 운영 통계에 개발 트래픽이 섞이지 않게 GTM 을 싣지 않는다.
 * 운영인데 값이 없거나 모양이 틀리면 빌드에서 멈춘다(통계가 조용히 빠지지 않게).
 */
export function getGtmId(): string | null {
  if (!isProductionDeploy()) return null;
  return gtmIdSchema.parse(process.env.GTM_ID);
}
