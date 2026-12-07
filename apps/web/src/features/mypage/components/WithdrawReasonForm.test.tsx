// 잡으려는 실패: 사유를 고르지 않았는데 [탈퇴하기]가 눌리는 것, 사유를 다 풀었는데 켜진 채 남는 것, 확인 시트가 안 열리는 것,
// 고른 사유를 서버 코드로 넘기지 않는 것, 시트 [취소]가 탈퇴를 요청하는 것
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { WithdrawReasonForm } from '@/features/mypage/components/WithdrawReasonForm';

function renderForm(isConfirmOpen = false) {
  const onConfirmOpenChange = vi.fn();
  const onWithdraw = vi.fn();
  const view = render(
    <WithdrawReasonForm
      isConfirmOpen={isConfirmOpen}
      onConfirmOpenChange={onConfirmOpenChange}
      isWithdrawing={false}
      onWithdraw={onWithdraw}
    />,
  );
  return { onConfirmOpenChange, onWithdraw, rerender: view.rerender };
}

// jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다(공용 Dialog 테스트와 같음)
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
});

describe('WithdrawReasonForm', () => {
  it('사유를 하나라도 고르면 탈퇴하기가 켜지고, 다 풀면 다시 꺼진다', async () => {
    const user = userEvent.setup();
    renderForm();
    const submit = screen.getByRole('button', { name: '탈퇴하기' });
    expect(submit).toBeDisabled();

    const reason = screen.getByRole('checkbox', {
      name: '찾은 답변이 정확하지 않아요',
    });
    await user.click(reason);
    expect(submit).toBeEnabled();

    await user.click(reason);
    expect(submit).toBeDisabled();
  });

  it('탈퇴하기를 누르면 확인 시트를 연다', async () => {
    const user = userEvent.setup();
    const { onConfirmOpenChange } = renderForm();

    await user.click(screen.getByRole('checkbox', { name: '기타' }));
    await user.click(screen.getByRole('button', { name: '탈퇴하기' }));

    expect(onConfirmOpenChange).toHaveBeenCalledWith(true);
  });

  it('시트의 탈퇴하기는 고른 사유를 서버 코드로 넘기고, 취소는 시트만 닫는다', async () => {
    const user = userEvent.setup();
    const { onConfirmOpenChange, onWithdraw, rerender } = renderForm();

    await user.click(screen.getByRole('checkbox', { name: '기타' }));
    await user.click(
      screen.getByRole('checkbox', { name: '다른 서비스를 쓰고 있어요' }),
    );
    rerender(
      <WithdrawReasonForm
        isConfirmOpen
        onConfirmOpenChange={onConfirmOpenChange}
        isWithdrawing={false}
        onWithdraw={onWithdraw}
      />,
    );
    const sheet = screen.getByRole('dialog', { name: '탈퇴할까요?' });

    await user.click(within(sheet).getByRole('button', { name: '취소' }));
    expect(onConfirmOpenChange).toHaveBeenCalledWith(false);
    expect(onWithdraw).not.toHaveBeenCalled();

    await user.click(within(sheet).getByRole('button', { name: '탈퇴하기' }));
    expect(onWithdraw).toHaveBeenCalledWith(['OTHER', 'USING_OTHER_SERVICE']);
  });
});
