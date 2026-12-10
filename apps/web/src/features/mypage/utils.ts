import type { MutationStatus } from '@tanstack/react-query';

export type WithdrawStep = 'reason' | 'failed' | 'done';

/**
 * 회원 탈퇴 화면의 단계 — 탈퇴 요청(A-8) 상태와 확인 창이 열렸는지로 정한다.
 * 첫 요청은 창이 열린 채 보내고 보내는 동안 창을 닫지 않는다. 그래서 보내는 중인데 창이 닫혀 있으면
 * 실패 화면의 [다시 시도하기]로 다시 보내는 중이다 — 그동안 실패 화면에 머문다.
 */
export function toWithdrawStep(
  status: MutationStatus,
  isConfirmOpen: boolean,
): WithdrawStep {
  if (status === 'success') return 'done';
  if (status === 'error') return 'failed';
  if (status === 'pending' && !isConfirmOpen) return 'failed';
  return 'reason';
}
