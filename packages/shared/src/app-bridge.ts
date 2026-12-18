import { z } from 'zod';

/**
 * 웹 ↔ 앱 브리지 메시지 — 웹(apps/web)과 앱 셸(apps/mobile)이 같은 정의를 쓴다(결정 기록 0020).
 * 봉투는 `{ type, payload? }` 를 JSON 문자열로 보낸다. 내용이 필요한 메시지만 `payload` 를 둔다.
 * 받은 쪽은 이 스키마로 검사해 통과한 것만 처리하고, 모르는 `type` 은 무시한다 — 옛 앱이 새 웹의 메시지를 받아도 깨지지 않게.
 * 메시지는 더하기만 한다. 이름 · 모양을 바꿔야 하면 새 이름으로 만든다(옛 앱이 몇 달씩 남는다).
 */

/** 웹 → 앱. 응답은 없다 */
export const webToAppMessageSchema = z.discriminatedUnion('type', [
  // 웹에서 로그아웃했다 — 앱이 따로 든 세션(공유 저장)도 끊는다
  z.object({ type: z.literal('LOGOUT') }),
  // 회원 탈퇴가 끝났다
  z.object({ type: z.literal('WITHDRAW') }),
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
