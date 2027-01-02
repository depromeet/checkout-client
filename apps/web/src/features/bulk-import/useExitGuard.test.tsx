// 잡으려는 실패: 나가기 확인 창을 기기 뒤로 가기로 닫은 뒤 앱이 "열린 것이 없다"고 알아, 다음 뒤로 가기가 묻지 않고 앱을 닫는 것
import { act, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { Dialog } from '@/components/dialog/Dialog';
import { useExitGuard } from '@/features/bulk-import/useExitGuard';
import { sendToApp } from '@/lib/app-bridge';

vi.mock('@/lib/app-bridge', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/app-bridge')>()),
  sendToApp: vi.fn(),
}));

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
  window.history.pushState(null, '', '/bulk-import/kakaotalk');
});

function GuardedScreen() {
  const { isConfirmOpen, setIsConfirmOpen } = useExitGuard(true, vi.fn());
  return (
    <div data-modal-history="">
      <Dialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title="나가기 확인"
        actions={null}
      >
        내용
      </Dialog>
    </div>
  );
}

async function pressBack() {
  await act(async () => {
    window.history.back();
    await new Promise((resolve) => setTimeout(resolve, 60));
  });
}

it('확인 창을 뒤로 가기로 닫아도 앱은 아직 지키는 중으로 알고, 다음 뒤로 가기가 다시 묻는다', async () => {
  render(<GuardedScreen />);

  await pressBack();
  expect(screen.getByRole('dialog')).toBeVisible();

  await pressBack();
  expect(screen.queryByRole('dialog')).toBeNull();
  // 앱이 마지막으로 받은 것이 '열림'이어야 뒤로 가기가 웹으로 온다
  expect(vi.mocked(sendToApp).mock.lastCall).toEqual([
    { type: 'MODAL_OPENED' },
  ]);

  await pressBack();
  expect(screen.getByRole('dialog')).toBeVisible();
});
