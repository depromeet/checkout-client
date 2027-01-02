// 잡으려는 실패: 한도를 넘었는데 담기가 눌리는 것, 제외한 이미지가 담기는 것,
// 제외 표시가 있는데 묻지 않고 나가 고른 것을 잃는 것, 나갔다 다시 골랐을 때 앞 제외 표시가 남는 것
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ImageExclusionScreen } from '@/features/import/components/ImageExclusionScreen';

const IMAGES = ['a', 'b', 'c', 'd'].map((hash) => ({
  prepared: { image: new Blob([hash]), originalHash: hash },
  previewUrl: `blob:http://localhost/${hash}`,
}));

const onSave = vi.fn();
const onClose = vi.fn();

beforeEach(() => {
  // jsdom 은 dialog 의 showModal · close 가 없다
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
  onSave.mockReset();
  onClose.mockReset();
  render(
    <ImageExclusionScreen
      open
      images={IMAGES}
      limit={2}
      rejectedCount={0}
      onRejectedNoticeDone={vi.fn()}
      onSave={onSave}
      onClose={onClose}
    />,
  );
});

const image = (order: number) =>
  screen.getByRole('button', { name: `${order}번째 이미지 제외` });
const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const leaveDialog = () =>
  screen.queryByRole('dialog', { name: '이미지를 담지 않고 나갈까요?' });

describe('ImageExclusionScreen', () => {
  it('담을 수 있는 장수에 맞을 때까지 담기를 끄고, 남긴 이미지만 고른 순서대로 담는다', () => {
    expect(screen.getByText('2개 초과')).toBeInTheDocument();
    fireEvent.click(image(3));
    expect(screen.getByText('1개 초과')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '3개 담기' })).toBeDisabled();

    fireEvent.click(image(1));
    expect(screen.queryByText(/초과/)).not.toBeInTheDocument();
    press('2개 담기');
    expect(onSave).toHaveBeenCalledExactlyOnceWith([
      IMAGES[1].prepared,
      IMAGES[3].prepared,
    ]);
  });

  it('다시 누르면 제외를 되돌린다', () => {
    fireEvent.click(image(1));
    expect(image(1)).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(image(1));
    expect(image(1)).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: '4개 담기' })).toBeDisabled();
  });

  it('제외한 것이 없으면 묻지 않고 나간다', () => {
    press('뒤로 가기');
    expect(leaveDialog()).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('제외한 것이 있으면 묻고, 계속하면 표시를 두고 나가면 지운다', () => {
    fireEvent.click(image(1));
    press('뒤로 가기');
    expect(leaveDialog()).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    press('계속하기');
    expect(leaveDialog()).not.toBeInTheDocument();
    expect(image(1)).toHaveAttribute('aria-pressed', 'true');

    press('뒤로 가기');
    press('나가기');
    expect(onClose).toHaveBeenCalledOnce();
    expect(image(1)).toHaveAttribute('aria-pressed', 'false');
  });
});
