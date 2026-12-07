// 잡으려는 실패: 탈퇴 실패가 완료처럼 보이는 것, [다시 시도하기] · [취소]가 엉뚱한 일을 하는 것, 다시 요청하는 중에 또 눌리는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { WithdrawResult } from '@/features/mypage/components/WithdrawResult';

describe('WithdrawResult', () => {
  it('실패면 실패 안내와 [다시 시도하기] · [취소]를 보인다', async () => {
    const onRetry = vi.fn();
    const onCancel = vi.fn();
    render(
      <WithdrawResult
        variant="failed"
        isRetrying={false}
        onRetry={onRetry}
        onCancel={onCancel}
      />,
    );

    expect(
      screen.getByRole('heading', { name: '탈퇴하지 못했어요' }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: '다시 시도하기' }),
    );
    expect(onRetry).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: '취소' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('다시 요청하는 중에는 두 버튼을 잠근다', () => {
    render(
      <WithdrawResult
        variant="failed"
        isRetrying
        onRetry={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('button', { name: '다시 시도하기' }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: '취소' })).toBeDisabled();
  });
});
