// 잡으려는 실패: open 을 올려도 바텀 시트가 모달로 열리지 않거나, 화면 낭독기가 읽을 이름이 붙지 않거나, 헤더 닫기 · Esc 가 부모에게 닫기를 알리지 않는 것
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';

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

describe('BottomSheet', () => {
  it('헤더가 없으면 aria-label 로 이름 붙은 모달로 열린다', () => {
    render(
      <BottomSheet open onOpenChange={vi.fn()} handle aria-label="탈퇴할까요?">
        내용
      </BottomSheet>,
    );

    expect(screen.getByRole('dialog', { name: '탈퇴할까요?' })).toHaveAttribute(
      'open',
    );
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce();
  });

  it('헤더 제목이 시트 이름이 되고, 닫기를 누르거나 Esc(cancel)를 누르면 onOpenChange(false) 를 부른다', async () => {
    const onOpenChange = vi.fn();
    render(
      <BottomSheet
        open
        onOpenChange={onOpenChange}
        handle={false}
        title="링크 추가"
        closeLabel="닫기"
      >
        내용
      </BottomSheet>,
    );

    const sheet = screen.getByRole('dialog', { name: '링크 추가' });
    await userEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    onOpenChange.mockClear();
    fireEvent(sheet, new Event('cancel', { cancelable: true }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
