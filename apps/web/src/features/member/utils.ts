import type { TermsAgreementStatus } from '@/features/member/api/get-terms-agreements.schema';
import type { TermsType } from '@/features/member/api/terms-type.schema';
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

// ── 약관 다시 동의 ───────────────────────────────────

/**
 * 동의가 남은 회원(`termsAgreementRequired` 참)이 다시 동의할 약관 — 지금 버전에 동의한 기록이 없는 것. 처음 가입하면 빈 배열이다.
 * 가입할 때 셋을 한 번에 받으므로, 지금 버전에 동의한 기록이 하나라도 있으면 가입을 마친 회원이다.
 * 셋의 버전이 한꺼번에 바뀌면 처음 가입과 구분할 수 없어 빈 배열이고 가입 동의로 받는다.
 * 동의했다가 철회한 것은 뺀다(`agreedAt` 이 남는다) — 철회한 회원에게는 다시 동의를 받지 않는다(PRD COMMON-03).
 * 예전 버전에서 철회한 것은 동의 상태(A-6)로 알 수 없어 들어간다.
 */
export function toChangedTermsTypes(
  agreements: readonly TermsAgreementStatus[],
): TermsType[] {
  if (agreements.every(({ agreedAt }) => agreedAt === null)) return [];
  return agreements
    .filter(({ agreed, agreedAt }) => !agreed && agreedAt === null)
    .map(({ type }) => type);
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
