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
