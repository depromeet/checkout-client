import { z } from 'zod';

/**
 * 웹 ↔ 앱 브리지 메시지 — 웹(apps/web)과 앱 셸(apps/mobile)이 같은 정의를 쓴다(결정 기록 0020).
 * 봉투는 `{ type, payload? }` 를 JSON 문자열로 보낸다. 내용이 필요한 메시지만 `payload` 를 둔다.
 * 받은 쪽은 이 스키마로 검사해 통과한 것만 처리하고, 모르는 `type` 은 무시한다 — 옛 앱이 새 웹의 메시지를 받아도 깨지지 않게.
 * 메시지는 더하기만 한다. 이름 · 모양을 바꿔야 하면 새 이름으로 만든다(옛 앱이 몇 달씩 남는다).
 */

/** 공유받은 파일을 한 번에 읽어 주는 가장 큰 크기 — 더 긴 구간은 웹이 나눠 부탁한다(결정 기록 0038) */
export const SHARED_FILE_PART_MAX_BYTES = 1024 * 1024;

/** 웹 → 앱. `READ_SHARED_FILE` 만 답(`SHARED_FILE_PART`)이 온다 */
export const webToAppMessageSchema = z.discriminatedUnion('type', [
  // 웹에서 로그아웃했다 — 앱이 따로 든 세션(공유 저장)도 끊는다
  z.object({ type: z.literal('LOGOUT') }),
  // 회원 탈퇴가 끝났다
  z.object({ type: z.literal('WITHDRAW') }),
  // 창 · 시트 · 메뉴가 열렸다 — 닫힐 때까지 Android 뒤로 가기는 그것을 닫는 데 쓴다(#431)
  z.object({ type: z.literal('MODAL_OPENED') }),
  // 열린 창 · 시트 · 메뉴가 하나도 남지 않았다
  z.object({ type: z.literal('MODAL_CLOSED') }),
  // 공유받은 파일의 한 구간을 읽어 달라(#517). 답은 `requestId` 가 같은 `SHARED_FILE_PART`
  z.object({
    type: z.literal('READ_SHARED_FILE'),
    payload: z.object({
      requestId: z.string().min(1),
      offset: z.int().nonnegative(),
      length: z.int().nonnegative().max(SHARED_FILE_PART_MAX_BYTES),
    }),
  }),
  // 공유받은 파일을 다 썼다 — 앱이 기기에서 지운다
  z.object({ type: z.literal('DELETE_SHARED_FILE') }),
]);

export type WebToAppMessage = z.infer<typeof webToAppMessageSchema>;

/** 받은 문자열을 웹 → 앱 메시지로 읽는다. JSON 이 아니거나 모르는 메시지면 `null` */
export function parseWebToAppMessage(data: string): WebToAppMessage | null {
  let json: unknown;
  try {
    json = JSON.parse(data);
  } catch {
    return null;
  }
  const result = webToAppMessageSchema.safeParse(json);
  return result.success ? result.data : null;
}

/**
 * 앱 → 웹. 셸이 `window.<APP_TO_WEB_RECEIVER>.receive(<JSON 문자열>)` 로 부른다(0020 통로). 웹은 답하지 않는다.
 * 웹이 받는 쪽을 아직 두지 않은 화면 · 남의 페이지에서는 아무 일도 없다 — 셸은 받는 쪽이 있을 때만 부른다.
 */
export const appToWebMessageSchema = z.discriminatedUnion('type', [
  // 앱이 다시 앞으로 왔다(다른 앱 · 홈 화면에서 돌아옴). Android 웹뷰는 이때 페이지에 가려짐 · 보임 신호를 주지 않아(12/19 실기기)
  // 카카오톡에서 돌아온 순간을 웹이 스스로 모른다(결정 기록 0024)
  z.object({ type: z.literal('APP_ACTIVE') }),
  // 바깥 링크(인앱 브라우저 · 다른 앱)를 열지 못했다 — 웹이 토스트로 알린다(PRD COMMON-06, #436)
  z.object({ type: z.literal('OPEN_LINK_FAILED') }),
  // `READ_SHARED_FILE` 의 답. 공유받은 파일이 없거나 읽지 못했으면 `part` 가 null 이다
  z.object({
    type: z.literal('SHARED_FILE_PART'),
    payload: z.object({
      requestId: z.string(),
      part: z
        .object({
          /** 파일 전체 크기(바이트) */
          fileSize: z.int().nonnegative(),
          /** 읽은 구간 — base64 */
          data: z.string(),
        })
        .nullable(),
    }),
  }),
]);

export type AppToWebMessage = z.infer<typeof appToWebMessageSchema>;

/** 웹이 앱 → 웹 메시지를 받으려고 `window` 에 두는 객체 이름 */
export const APP_TO_WEB_RECEIVER = 'CheckOutBridge';

/** 받은 문자열을 앱 → 웹 메시지로 읽는다. JSON 이 아니거나 모르는 메시지면 `null` */
export function parseAppToWebMessage(data: string): AppToWebMessage | null {
  let json: unknown;
  try {
    json = JSON.parse(data);
  } catch {
    return null;
  }
  const result = appToWebMessageSchema.safeParse(json);
  return result.success ? result.data : null;
}

/**
 * 앱 웹뷰가 사용자 에이전트 끝에 덧붙이는 이름 — `CheckOutApp/<앱 버전>` (결정 기록 0021).
 * 웹은 이것으로 앱 안인지, 몇 버전 앱인지 안다. 서버 렌더링에서도 요청 머리말로 읽을 수 있다.
 */
const APP_USER_AGENT_NAME = 'CheckOutApp';

export function toAppUserAgent(appVersion: string): string {
  return `${APP_USER_AGENT_NAME}/${appVersion}`;
}

const APP_USER_AGENT_PATTERN = new RegExp(
  `(?:^|\\s)${APP_USER_AGENT_NAME}/(\\S+)`,
);

/** 사용자 에이전트에서 앱 버전을 읽는다. 앱 웹뷰가 아니면(브라우저) `null` */
export function readAppVersion(userAgent: string): string | null {
  const match = APP_USER_AGENT_PATTERN.exec(userAgent);
  return match === null ? null : (match[1] ?? null);
}

/**
 * 앱 버전이 `minimum` 이상인가 — 새 셸 기능에 기대는 웹 갈래를 옛 앱에서 끄는 데 쓴다(결정 기록 0020 옛 앱 대응).
 * `major.minor.patch` 숫자만 비교한다. 모양이 다르면(숫자가 아닌 칸 등) 옛 앱으로 본다 — 모르는 앱에 새 갈래를 켜지 않는다.
 */
export function isAppVersionAtLeast(version: string, minimum: string): boolean {
  const current = parseAppVersion(version);
  const required = parseAppVersion(minimum);
  if (current === null || required === null) return false;
  for (let i = 0; i < required.length; i++) {
    const a = current[i] ?? 0;
    const b = required[i] ?? 0;
    if (a !== b) return a > b;
  }
  return true;
}

const APP_VERSION_PATTERN = /^\d+(?:\.\d+){0,2}$/;

function parseAppVersion(version: string): number[] | null {
  if (!APP_VERSION_PATTERN.test(version)) return null;
  return version.split('.').map(Number);
}
