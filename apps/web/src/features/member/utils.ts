import { ApiError } from '@/lib/api/api-error';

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

// ── 외부 AI 전송 동의 ────────────────────────────────

/**
 * 외부 AI 전송 동의를 철회한 상태인가 — 가입을 마친 회원(`termsAgreementRequired` 거짓)에서 `aiTransferAgreed` 가 거짓이면 철회다
 * (서버 인증 A-5 · 채팅 0절 · 가져오기 1절). 철회 동안 외부 AI로 보내는 동작을 막는다 (PRD COMMON-03)
 */
export function isAiConsentWithdrawn(me: {
  termsAgreementRequired: boolean;
  aiTransferAgreed: boolean;
}) {
  return !me.termsAgreementRequired && !me.aiTransferAgreed;
}

/**
 * 외부 AI로 보내는 요청(질문 C-2 · 다시 묻기 C-4 · 링크 저장 I-1 · 다시 정리 I-3)이 동의가 없어 막힌 실패(403).
 * 철회 전용 코드는 없어 필수 약관 동의가 남은 경우와 같다
 */
export function isConsentRequiredError(error: unknown) {
  return (
    error instanceof ApiError && error.code === 'AUTH_TERMS_AGREEMENT_REQUIRED'
  );
}
