// 잡으려는 실패: 동의를 철회했는데 공유받은 대화를 먼저 읽는 것, 동의해도 이어지지 않는 것,
// 동의하지 않았는데 대화 파일이 기기에 남거나 나가기가 두 번 되는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';

import { ExportFileProvider } from '@/features/bulk-import/components/ExportFileProvider';
import { SharedKakaoScreen } from '@/features/bulk-import/components/SharedKakaoScreen';
import {
  deleteSharedFile,
  openSharedFile,
} from '@/features/bulk-import/shared-file';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { ROUTES } from '@/lib/routes';

vi.mock('@/features/bulk-import/shared-file', () => ({
  canReceiveSharedFile: () => true,
  openSharedFile: vi.fn(),
  deleteSharedFile: vi.fn(),
}));
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
  useRouter: () => ({ replace, back: vi.fn() }),
}));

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
  window.history.pushState(null, '', ROUTES.bulkImportKakaoTalk);
  replace.mockReset();
  vi.mocked(deleteSharedFile).mockReset();
  vi.mocked(openSharedFile).mockReset().mockResolvedValue(null);
});

const me = (aiTransferAgreed: boolean) =>
  myInfoSchema.parse({
    memberId: 1,
    nickname: '나',
    loginProvider: 'KAKAO',
    email: null,
    joinedAt: '2026-11-20T01:00:00Z',
    termsAgreementRequired: false,
    aiTransferAgreed,
  });

function renderWithdrawn() {
  const client = makeQueryClient();
  const { queryKey } = memberQueries.me();
  client.setQueryData(queryKey, me(false));
  render(
    <QueryClientProvider client={client}>
      <ExportFileProvider>
        <SharedKakaoScreen />
      </ExportFileProvider>
    </QueryClientProvider>,
  );
  return { agree: () => act(() => client.setQueryData(queryKey, me(true))) };
}

it('동의를 철회했으면 읽기 전에 묻고, 동의하면 이어서 읽는다', async () => {
  const { agree } = renderWithdrawn();
  expect(screen.getByRole('dialog')).toHaveAccessibleName(
    '이 기능을 쓰려면 외부 AI 전송 동의가 필요해요',
  );
  expect(openSharedFile).not.toHaveBeenCalled();

  agree();
  await waitFor(() => expect(openSharedFile).toHaveBeenCalledOnce());
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

it.each([
  [
    '[취소]',
    () => userEvent.click(screen.getByRole('button', { name: '취소' })),
  ],
  ['기기 뒤로 가기', async () => window.history.back()],
])('%s로 닫으면 파일을 지우고 한 번만 나간다', async (_, close) => {
  renderWithdrawn();
  await act(async () => {
    await close();
    // 걷히는 뒤로 가기까지 기다린다
    await new Promise((resolve) => setTimeout(resolve, 80));
  });
  expect(replace).toHaveBeenCalledExactlyOnceWith(ROUTES.collection);
  expect(deleteSharedFile).toHaveBeenCalledOnce();
  expect(openSharedFile).not.toHaveBeenCalled();
});
