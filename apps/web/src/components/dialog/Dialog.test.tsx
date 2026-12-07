// 잡으려는 실패: open 을 올려도 모달로 열리지 않거나, Esc(cancel) · 브라우저 닫힘(close)이 부모에게 닫기를 알리지 않거나, 제목 · 설명이 창 이름으로 연결되지 않는 것
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';

// jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다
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

describe('Dialog', () => {
  it('open 이면 모달로 열리고, 제목 · 설명으로 이름 붙은 창이 된다', () => {
    render(
      <Dialog
        open
        onOpenChange={vi.fn()}
        variant="single"
        align="left"
        title="새 대화를 시작할까요?"
        actions={
          <Button variant="primary" size="medium">
            확인
          </Button>
        }
      >
        지금까지 나눈 대화는 다시 볼 수 없어요.
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog', {
      name: '새 대화를 시작할까요?',
    });
    expect(dialog).toHaveAccessibleDescription(
      '지금까지 나눈 대화는 다시 볼 수 없어요.',
    );
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce();
  });

  it('제목이 없으면 aria-label 이 창 이름이 된다', () => {
    render(
      <Dialog
        open
        onOpenChange={vi.fn()}
        variant="single"
        align="center"
        aria-label="알림"
        actions={null}
      >
        설명
      </Dialog>,
    );

    expect(screen.getByRole('dialog', { name: '알림' })).toBeInTheDocument();
  });

  it('Esc(cancel)를 누르면 스스로 닫지 않고 onOpenChange(false) 를 부르며, open 이 내려가면 닫힌다', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Dialog
        open
        onOpenChange={onOpenChange}
        variant="double"
        align="left"
        title="로그아웃할까요?"
        actions={null}
      >
        설명
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog');
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(dialog).toHaveAttribute('open');

    rerender(
      <Dialog
        open={false}
        onOpenChange={onOpenChange}
        variant="double"
        align="left"
        title="로그아웃할까요?"
        actions={null}
      >
        설명
      </Dialog>,
    );
    expect(dialog).not.toHaveAttribute('open');
  });

  it('브라우저가 부모 모르게 닫으면(close) onOpenChange(false) 로 알린다', () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog
        open
        onOpenChange={onOpenChange}
        variant="vertical"
        align="left"
        title="로그아웃할까요?"
        actions={null}
      >
        설명
      </Dialog>,
    );

    fireEvent(screen.getByRole('dialog'), new Event('close'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
