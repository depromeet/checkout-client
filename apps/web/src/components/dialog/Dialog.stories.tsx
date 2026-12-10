import { type ReactNode, useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components/button/Button';
import {
  Dialog,
  type DialogTone,
  type DialogVariant,
} from '@/components/dialog/Dialog';

/** 시안 Tone × Type 별 버튼 — Tone 은 여백을 `tone` 으로, 버튼 색은 넣는 Button 의 variant 로 고른다 */
const ACTIONS: Record<DialogTone, Record<DialogVariant, ReactNode>> = {
  default: {
    single: (
      <Button variant="primary" size="medium">
        확인
      </Button>
    ),
    double: (
      <>
        <Button variant="secondary" size="medium">
          취소
        </Button>
        <Button variant="primary" size="medium">
          확인
        </Button>
      </>
    ),
    vertical: (
      <>
        <Button variant="primary" size="medium">
          확인
        </Button>
        <Button variant="text" size="medium">
          취소
        </Button>
      </>
    ),
  },
  negative: {
    single: (
      <Button variant="negative" size="medium">
        삭제
      </Button>
    ),
    double: (
      <>
        <Button variant="text" size="medium">
          취소
        </Button>
        <Button variant="negative" size="medium">
          삭제
        </Button>
      </>
    ),
    vertical: (
      <>
        <Button variant="negative" size="medium">
          삭제
        </Button>
        <Button variant="text" size="medium">
          취소
        </Button>
      </>
    ),
  },
};

/** 시안 글자 그대로 · 처음부터 열린 창 */
const BASE = {
  open: true,
  onOpenChange: fn(),
  title: '다이얼로그 타이틀',
  /** 본문(시안 "설명") */
  children: '설명이 필요한 경우 여기에 두 줄 정도로 적어요.',
};

function storyArgs(
  tone: DialogTone,
  variant: DialogVariant,
  align: 'left' | 'center',
) {
  return { ...BASE, tone, variant, align, actions: ACTIONS[tone][variant] };
}

const meta = {
  title: '컴포넌트/Dialog',
  component: Dialog,
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof Dialog>;

/** 시안 Tone=Default, Type=Single, Align=Left */
export const DefaultSingleLeft: Story = {
  args: storyArgs('default', 'single', 'left'),
};

/** 시안 Tone=Default, Type=Single, Align=Center */
export const DefaultSingleCenter: Story = {
  args: storyArgs('default', 'single', 'center'),
};

/** 시안 Tone=Default, Type=Double, Align=Left */
export const DefaultDoubleLeft: Story = {
  args: storyArgs('default', 'double', 'left'),
};

/** 시안 Tone=Default, Type=Double, Align=Center */
export const DefaultDoubleCenter: Story = {
  args: storyArgs('default', 'double', 'center'),
};

/** 시안 Tone=Default, Type=Vertical, Align=Left */
export const DefaultVerticalLeft: Story = {
  args: storyArgs('default', 'vertical', 'left'),
};

/** 시안 Tone=Default, Type=Vertical, Align=Center */
export const DefaultVerticalCenter: Story = {
  args: storyArgs('default', 'vertical', 'center'),
};

/** 시안 Tone=Negative, Type=Single, Align=Left */
export const NegativeSingleLeft: Story = {
  args: storyArgs('negative', 'single', 'left'),
};

/** 시안 Tone=Negative, Type=Single, Align=Center */
export const NegativeSingleCenter: Story = {
  args: storyArgs('negative', 'single', 'center'),
};

/** 시안 Tone=Negative, Type=Double, Align=Left */
export const NegativeDoubleLeft: Story = {
  args: storyArgs('negative', 'double', 'left'),
};

/** 시안 Tone=Negative, Type=Double, Align=Center */
export const NegativeDoubleCenter: Story = {
  args: storyArgs('negative', 'double', 'center'),
};

/** 시안 Tone=Negative, Type=Vertical, Align=Left */
export const NegativeVerticalLeft: Story = {
  args: storyArgs('negative', 'vertical', 'left'),
};

/** 시안 Tone=Negative, Type=Vertical, Align=Center */
export const NegativeVerticalCenter: Story = {
  args: storyArgs('negative', 'vertical', 'center'),
};

/** 부모가 open 을 쥐는 실제 쓰임새(C-22) — 버튼으로 열고, 취소로 닫는다 */
function DialogExample() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        대화창 열기
      </button>
      <Dialog
        open={isOpen}
        onOpenChange={setIsOpen}
        variant="double"
        title={BASE.title}
        actions={
          <>
            <Button
              variant="secondary"
              size="medium"
              onClick={() => setIsOpen(false)}
            >
              취소
            </Button>
            <Button
              variant="primary"
              size="medium"
              onClick={() => setIsOpen(false)}
            >
              확인
            </Button>
          </>
        }
      >
        {BASE.children}
      </Dialog>
    </>
  );
}

/**
 * 실제 브라우저에서 본다 — jsdom 은 showModal 을 흉내로만 한다:
 * 열면 진짜 모달(`:modal`, 바깥 못 누름)로 뜨고 제목이 먼저 포커스된다. 취소로 닫으면 포커스가 연 버튼으로 돌아온다.
 * Esc 는 여기서 못 본다 — 스크립트가 만든 키 입력에는 브라우저가 cancel 을 보내지 않는다. Esc → onOpenChange 는 Dialog.test 가 본다.
 */
export const OpenAndClose: Story = {
  render: () => <DialogExample />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole('button', { name: '대화창 열기' });

    await userEvent.click(opener);
    const dialog = await within(document.body).findByRole('dialog', {
      name: BASE.title,
    });
    await expect(dialog.matches(':modal')).toBe(true);
    await expect(within(dialog).getByRole('heading')).toHaveFocus();
    const cancel = within(dialog).getByRole('button', { name: '취소' });
    await expect(getComputedStyle(cancel).outlineStyle).toBe('none');

    await userEvent.tab();
    await expect(cancel).toHaveFocus();
    await expect(getComputedStyle(cancel).outlineStyle).not.toBe('none');

    await userEvent.click(cancel);
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    await expect(opener).toHaveFocus();
  },
};
