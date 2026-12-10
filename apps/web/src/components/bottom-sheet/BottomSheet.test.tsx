// 잡으려는 실패: open 을 올려도 바텀 시트가 모달로 열리지 않거나, 화면 낭독기가 읽을 이름이 붙지 않거나, 헤더 닫기 · Esc 가 부모에게 닫기를 알리지 않는 것,
// 바깥 누르기를 켰는데 딤을 눌러도 닫히지 않거나 · 시트 안을 눌러도 닫히는 것, 켜지 않은 시트가 딤에 닫히는 것,
// 입력 칸 글자를 끌어 선택하다 딤에서 떼면 닫혀 쓰던 내용이 사라지는 것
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

  it('closeOnBackdropClick 을 켜면 딤(시트 밖)을 눌렀을 때만 닫는다', () => {
    const onOpenChange = vi.fn();
    render(
      <BottomSheet
        open
        onOpenChange={onOpenChange}
        handle
        aria-label="새로운 링크 담기"
        closeOnBackdropClick
      >
        <p>내용</p>
      </BottomSheet>,
    );
    const sheet = screen.getByRole('dialog', { name: '새로운 링크 담기' });
    // jsdom 은 레이아웃이 없어 시트 사각형이 (0,0) 한 점 — 그 밖을 누르면 딤이다
    vi.spyOn(sheet, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 500, 393, 300),
    );

    fireEvent.mouseDown(screen.getByText('내용'));
    fireEvent.click(screen.getByText('내용'));
    pressAt(sheet, 100, 600);
    expect(onOpenChange).not.toHaveBeenCalled();

    pressAt(sheet, 100, 100);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('시트 안에서 누르기를 시작해 딤에서 떼면 닫지 않는다', () => {
    const onOpenChange = vi.fn();
    render(
      <BottomSheet
        open
        onOpenChange={onOpenChange}
        handle
        aria-label="새로운 링크 담기"
        closeOnBackdropClick
      >
        <input aria-label="링크" />
      </BottomSheet>,
    );
    const sheet = screen.getByRole('dialog', { name: '새로운 링크 담기' });
    vi.spyOn(sheet, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 500, 393, 300),
    );

    // 글자를 끌어 선택하다 딤에서 떼면 브라우저는 두 곳의 공통 부모인 dialog 에 바깥 좌표 click 을 보낸다
    fireEvent.mouseDown(screen.getByRole('textbox', { name: '링크' }));
    fireEvent.click(sheet, { clientX: 100, clientY: 100 });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('closeOnBackdropClick 을 켜지 않으면 딤을 눌러도 닫지 않는다', () => {
    const onOpenChange = vi.fn();
    render(
      <BottomSheet
        open
        onOpenChange={onOpenChange}
        handle
        aria-label="탈퇴할까요?"
      >
        내용
      </BottomSheet>,
    );
    const sheet = screen.getByRole('dialog', { name: '탈퇴할까요?' });
    vi.spyOn(sheet, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 500, 393, 300),
    );

    pressAt(sheet, 100, 100);
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

/** 같은 자리에서 누르고 떼기 — 딤 누르기는 누르기 시작과 click 이 둘 다 딤이어야 한다 */
function pressAt(sheet: HTMLElement, clientX: number, clientY: number) {
  fireEvent.mouseDown(sheet, { clientX, clientY });
  fireEvent.click(sheet, { clientX, clientY });
}
