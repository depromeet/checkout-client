import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';

interface DialogExampleProps {
  title: string;
  description: string;
  action: string;
  actionColor: 'primary' | 'negative';
}

/** 부모가 open 을 쥐는 실제 쓰임새(C-22) — 버튼으로 열고, 취소 · Esc 로 닫는다 */
function DialogExample({
  title,
  description,
  action,
  actionColor,
}: DialogExampleProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        대화창 열기
      </button>
      <Dialog
        open={isOpen}
        onOpenChange={setIsOpen}
        title={title}
        actions={
          <>
            <Button
              variant="text"
              size="medium"
              onClick={() => setIsOpen(false)}
            >
              취소
            </Button>
            <Button
              variant={actionColor}
              size="medium"
              onClick={() => setIsOpen(false)}
            >
              {action}
            </Button>
          </>
        }
      >
        {description}
      </Dialog>
    </>
  );
}

const meta = {
  title: '컴포넌트/Dialog',
  component: DialogExample,
} satisfies Meta<typeof DialogExample>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * 시안 새 대화 시작하기 확인(CHAT-07). 실제 브라우저에서 본다 — jsdom 은 showModal 을 흉내로만 한다:
 * 열면 진짜 모달(`:modal`, 바깥 못 누름)로 뜨고 포커스가 안으로, 취소로 닫으면 포커스가 연 버튼으로 돌아온다.
 * Esc 는 여기서 못 본다 — 스크립트가 만든 키 입력에는 브라우저가 cancel 을 보내지 않는다. Esc → onOpenChange 는 Dialog.test 가 본다.
 */
export const NewChat: Story = {
  args: {
    title: '새 대화를 시작할까요?',
    description: '지금까지 나눈 대화는 다시 볼 수 없어요.',
    action: '새 대화 시작하기',
    actionColor: 'primary',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole('button', { name: '대화창 열기' });

    await userEvent.click(opener);
    const dialog = await within(document.body).findByRole('dialog', {
      name: '새 대화를 시작할까요?',
    });
    await expect(dialog.matches(':modal')).toBe(true);
    await expect(dialog.contains(document.activeElement)).toBe(true);

    await userEvent.click(within(dialog).getByRole('button', { name: '취소' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    await expect(opener).toHaveFocus();
  },
};

/** 시안 동의 철회 확인(COMMON-03) — 동작 버튼이 Negative */
export const Withdraw: Story = {
  args: {
    title: '외부 AI 전송 동의를 철회할까요?',
    description:
      '철회하면 새 링크 저장과 챗봇 질문을 쓸 수 없어요. 담아둔 정보와 대화는 그대로 볼 수 있어요. 다시 동의하면 바로 이전처럼 쓸 수 있어요.',
    action: '철회하기',
    actionColor: 'negative',
  },
};
