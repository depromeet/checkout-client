// 서비스가 한국 사용자 대상이라 날짜는 한국 시간으로 자른다 — 기기 시간대에 따라 가입일이 하루 갈리지 않게
const SERVICE_TIME_ZONE = 'Asia/Seoul';

const DATE_PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: SERVICE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** 서버 시각(ISO)을 시안 날짜 모양 `2026.12.12` 로 */
export function formatDate(isoDateTime: string) {
  // en-CA 는 `2026-12-12` 로 찍는다 — 시안 구분자 점으로 바꾼다
  return DATE_PARTS.format(new Date(isoDateTime)).replaceAll('-', '.');
}

/**
 * 입구(`MemberGate` · `SignupConsentGate`)가 할 일 — 내 정보(A-5)를 받은 뒤에 정한다(불러오는 중 · 실패는 경계가 맡는다).
 * - `leave`: 내 정보가 보낼 쪽이다 — 다른 화면으로 보낸다
 * - `wait`: 보낼 쪽 값이지만 다시 받는 중이다 — 옛 캐시로 보내지 않고 가린 채 기다린다(가입 동의를 저장한 직후 등)
 * - `stay`: 안쪽 화면을 보인다
 */
export type GateAction = 'stay' | 'wait' | 'leave';

export function toGateAction(
  shouldLeave: boolean,
  isFetching: boolean,
): GateAction {
  if (!shouldLeave) return 'stay';
  return isFetching ? 'wait' : 'leave';
}
