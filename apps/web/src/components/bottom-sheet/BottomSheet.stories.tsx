import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';

/** 시안 콘텐츠 자리표시(`Slot/Placeholder`) — 높이 160 · 점선 `color/border-strong` · 바탕 `color/fill-pressed` */
function ContentPlaceholder() {
  return (
    // ⚠️ C-56 예외: 자리표시 높이 160 — 시안에 토큰이 없다(스토리 전용)
    <div className="flex h-[160px] items-center justify-center rounded-12 border border-dashed border-border-strong bg-fill-pressed typo-caption-1-regular text-text-alternative">
      콘텐츠 영역 · Content Swap으로 교체
    </div>
  );
}

const FOOTER = (
  <Cta variant="single" safeArea>
    <Button variant="primary" size="large">
      확인
    </Button>
  </Cta>
);

/** 부모가 open 을 쥐는 실제 쓰임새(C-22) — 버튼으로 열고, 닫기 버튼으로 닫는다 */
function BottomSheetExample() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        시트 열기
      </button>
      <BottomSheet
        open={isOpen}
        onOpenChange={setIsOpen}
        handle
        title="바텀시트 타이틀"
        closeLabel="닫기"
        footer={FOOTER}
      >
        <ContentPlaceholder />
      </BottomSheet>
    </>
  );
}

const meta = {
  title: '컴포넌트/Bottom Sheet',
  component: BottomSheet,
} satisfies Meta<typeof BottomSheet>;

export default meta;
type Story = StoryObj<typeof BottomSheet>;

/** 시안 Bottom Sheet — 핸들 · 헤더 · 콘텐츠 · 푸터 모두 켬. 닫기 이름 "닫기"는 시안에 글자가 없어 붙였다 */
export const Default: Story = {
  args: {
    open: true,
    onOpenChange: fn(),
    handle: true,
    title: '바텀시트 타이틀',
    closeLabel: '닫기',
    footer: FOOTER,
    children: <ContentPlaceholder />,
  },
};

/**
 * 실제 브라우저에서 본다: 화면 아래에 붙어 진짜 모달(`:modal`)로 열리고 포커스가 안으로, 닫기로 닫으면 포커스가 연 버튼으로 돌아온다.
 * Esc 는 스크립트 키 입력으로 브라우저 cancel 이 오지 않아 여기서 못 본다 — Dialog.test 가 같은 훅으로 본다.
 */
export const OpenAndClose: Story = {
  render: () => <BottomSheetExample />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole('button', { name: '시트 열기' });

    await userEvent.click(opener);
    const sheet = await within(document.body).findByRole('dialog', {
      name: '바텀시트 타이틀',
    });
    await expect(sheet.matches(':modal')).toBe(true);
    await expect(sheet.contains(document.activeElement)).toBe(true);
    const { bottom } = sheet.getBoundingClientRect();
    await expect(Math.round(bottom)).toBe(window.innerHeight);

    await userEvent.click(within(sheet).getByRole('button', { name: '닫기' }));
    await waitFor(() => expect(sheet).not.toHaveAttribute('open'));
    await expect(opener).toHaveFocus();
  },
};
