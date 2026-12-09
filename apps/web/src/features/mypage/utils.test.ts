// 잡으려는 실패: 다시 보내는 동안 실패 화면 대신 사유 화면이 보이는 것, 첫 요청 중에 실패 화면이 보이는 것
import type { MutationStatus } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { toWithdrawStep, type WithdrawStep } from '@/features/mypage/utils';

describe('toWithdrawStep', () => {
  it.each<[MutationStatus, boolean, WithdrawStep]>([
    ['idle', false, 'reason'],
    ['idle', true, 'reason'],
    ['pending', true, 'reason'],
    ['error', false, 'failed'],
    ['pending', false, 'failed'],
    ['success', false, 'done'],
  ])('요청 %s · 시트 열림 %s → %s', (status, isConfirmOpen, step) => {
    expect(toWithdrawStep(status, isConfirmOpen)).toBe(step);
  });
});
