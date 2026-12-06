import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { ActionArea } from '@/components/action-area/ActionArea';
import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';

/** 시안 회원 탈퇴 확인(COMMON-04) — 부모가 open 을 쥐고(C-22) 시트 안 내용은 쓰는 쪽이 채운다 */
function WithdrawSheet() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        시트 열기
      </button>
      <BottomSheet
        open={isOpen}
        onOpenChange={setIsOpen}
        aria-label="탈퇴할까요?"
      >
        <div className="flex flex-col gap-12 px-20 pt-32 pb-20">
          <h2 className="typo-heading-1-bold text-black">탈퇴할까요?</h2>
          <p className="typo-body-1-reading-regular text-gray-900">
            모아둔 정보와 메모, 챗봇과 나눈 대화를 다시 볼 수 없어요.
          </p>
        </div>
        <ActionArea variant="strong">
          <Button
            variant="primary"
            size="large"
            onClick={() => setIsOpen(false)}
          >
            탈퇴하기
          </Button>
          <Button
            variant="outlined"
            size="large"
            onClick={() => setIsOpen(false)}
          >
            취소
          </Button>
        </ActionArea>
      </BottomSheet>
    </>
  );
}

const meta = {
  title: '컴포넌트/BottomSheet',
  component: WithdrawSheet,
} satisfies Meta<typeof WithdrawSheet>;

export default meta;

/**
 * 실제 브라우저에서 본다: 화면 아래에 붙어 진짜 모달(`:modal`)로 열리고, 취소로 닫으면 포커스가 연 버튼으로 돌아온다.
 * Esc 는 스크립트 키 입력으로 브라우저 cancel 이 오지 않아 여기서 못 본다 — Dialog.test 가 같은 훅으로 본다.
 */
export const Withdraw: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole('button', { name: '시트 열기' });

    await userEvent.click(opener);
    const sheet = await within(document.body).findByRole('dialog', {
      name: '탈퇴할까요?',
    });
    await expect(sheet.matches(':modal')).toBe(true);
    const { bottom } = sheet.getBoundingClientRect();
    await expect(Math.round(bottom)).toBe(window.innerHeight);

    await userEvent.click(within(sheet).getByRole('button', { name: '취소' }));
    await waitFor(() => expect(sheet).not.toHaveAttribute('open'));
    await expect(opener).toHaveFocus();
  },
};
