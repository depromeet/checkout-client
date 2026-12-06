// 잡으려는 실패: 서버 동의 상태와 다른 상태 · 창을 그림, 창의 확인 · 취소가 엉뚱한 일을 함, 저장 실패가 창 안에 안 보임, 불러오기 실패가 안 보임
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConsentSettingsView } from '@/features/consent/components/ConsentSettingsView';
import { termsAgreementStatusSchema } from '@/features/member/api/get-terms-agreements.schema';

function aiTransfer(agreed: boolean) {
  return termsAgreementStatusSchema.parse({
    type: 'AI_TRANSFER',
    required: false,
    version: '1',
    agreed,
    agreedAt: '2026-12-12T03:00:00Z',
  });
}

interface RenderOptions {
  agreed?: boolean;
  isDialogOpen?: boolean;
  saveErrorMessage?: string | null;
}

function renderView({
  agreed = true,
  isDialogOpen = false,
  saveErrorMessage = null,
}: RenderOptions = {}) {
  const onDialogOpenChange = vi.fn();
  const onConfirm = vi.fn();
  render(
    <ConsentSettingsView
      agreement={aiTransfer(agreed)}
      loadErrorMessage={null}
      isDialogOpen={isDialogOpen}
      onDialogOpenChange={onDialogOpenChange}
      isSaving={false}
      saveErrorMessage={saveErrorMessage}
      onConfirm={onConfirm}
    />,
  );
  return { onDialogOpenChange, onConfirm };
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

describe('ConsentSettingsView', () => {
  it('동의함과 동의한 날을 보여 주고, [동의 철회하기]가 창을 연다', async () => {
    const { onDialogOpenChange } = renderView();

    expect(screen.getByText('동의함')).toBeInTheDocument();
    expect(screen.getByText('2026.12.12')).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: /동의 철회하기/ }),
    );
    expect(onDialogOpenChange).toHaveBeenCalledWith(true);
  });

  it('동의함이면 철회 창 — [철회하기]는 확인, [취소]는 닫기', async () => {
    const { onDialogOpenChange, onConfirm } = renderView({
      isDialogOpen: true,
    });
    const dialog = screen.getByRole('dialog', {
      name: '외부 AI 전송 동의를 철회할까요?',
    });

    await userEvent.click(
      within(dialog).getByRole('button', { name: '철회하기' }),
    );
    expect(onConfirm).toHaveBeenCalledOnce();

    await userEvent.click(within(dialog).getByRole('button', { name: '취소' }));
    expect(onDialogOpenChange).toHaveBeenCalledWith(false);
  });

  it('철회함이면 [다시 동의하기]와 다시 동의 창을 보인다', () => {
    renderView({ agreed: false, isDialogOpen: true });

    expect(screen.getByText('철회함')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /다시 동의하기/ }),
    ).toBeInTheDocument();
    const dialog = screen.getByRole('dialog', {
      name: '외부 AI 전송에 다시 동의할까요?',
    });
    expect(
      within(dialog).getByRole('button', { name: '동의하기' }),
    ).toBeInTheDocument();
  });

  it('저장이 실패하면 창 안에 실패 문구를 띄운다', () => {
    renderView({ isDialogOpen: true, saveErrorMessage: '연결 실패' });

    const dialog = screen.getByRole('dialog', {
      name: '외부 AI 전송 동의를 철회할까요?',
    });
    expect(within(dialog).getByRole('alert')).toHaveTextContent('연결 실패');
  });

  it('동의 상태를 못 받으면 실패 문구를 띄운다', () => {
    render(
      <ConsentSettingsView
        agreement={undefined}
        loadErrorMessage="연결 실패"
        isDialogOpen={false}
        onDialogOpenChange={vi.fn()}
        isSaving={false}
        saveErrorMessage={null}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('연결 실패');
  });
});
