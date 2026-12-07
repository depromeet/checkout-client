// 잡으려는 실패: 철회 · 재동의 창이 엉뚱한 상태에서 뜨거나, 확인한 뒤 동의 상태 표시와 다음 동작이 바뀌지 않는 것
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConsentSettings } from '@/features/mypage/components/ConsentSettings';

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

describe('ConsentSettings', () => {
  it('철회하면 철회함으로 바뀌고, 다시 동의하면 동의함으로 돌아온다', async () => {
    const user = userEvent.setup();
    render(<ConsentSettings />);
    expect(screen.getByText('동의함')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /동의 철회하기/ }));
    const withdraw = screen.getByRole('dialog', {
      name: '외부 AI 전송 동의를 철회할까요?',
    });
    await user.click(
      within(withdraw).getByRole('button', { name: '철회하기' }),
    );
    expect(screen.getByText('철회함')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /다시 동의하기/ }));
    const reagree = screen.getByRole('dialog', {
      name: '외부 AI 전송에 다시 동의할까요?',
    });
    await user.click(within(reagree).getByRole('button', { name: '동의하기' }));
    expect(screen.getByText('동의함')).toBeInTheDocument();
  });

  it('철회 창에서 취소하면 그대로 동의함이다', async () => {
    const user = userEvent.setup();
    render(<ConsentSettings />);

    await user.click(screen.getByRole('button', { name: /동의 철회하기/ }));
    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(screen.getByText('동의함')).toBeInTheDocument();
    expect(
      screen.queryByRole('dialog', { name: '외부 AI 전송 동의를 철회할까요?' }),
    ).not.toBeInTheDocument();
  });

  it('철회 창의 점 목록이 창 설명으로 읽힌다', async () => {
    const user = userEvent.setup();
    render(<ConsentSettings />);

    await user.click(screen.getByRole('button', { name: /동의 철회하기/ }));

    expect(
      screen.getByRole('dialog', { name: '외부 AI 전송 동의를 철회할까요?' }),
    ).toHaveAccessibleDescription(
      expect.stringContaining(
        '새 링크 저장과 챗봇 질문을 쓸 수 없어요. 정리 중인 정보는 정리가 멈춰요.',
      ),
    );
  });
});
