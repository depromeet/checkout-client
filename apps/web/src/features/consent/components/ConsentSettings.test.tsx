// 잡으려는 실패: 서버 동의 상태와 다른 상태 · 창을 그림, 창 본문이 창 설명으로 안 읽힘, 창의 확인 · 취소가 엉뚱한 일을 함, 저장 실패가 창 안에 안 보임,
// 창이 닫히기 전에 다시 받은 동의 상태로 열린 창이 반대 창 문구로 바뀜(#347)
// 불러오기 실패는 경계(QueryBoundary 시험)가 본다
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConsentSettings } from '@/features/consent/components/ConsentSettings';
import { termsAgreementsSchema } from '@/features/member/api/get-terms-agreements.schema';
import { memberQueries } from '@/features/member/member-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';

const withdraw = {
  mutate: vi.fn(),
  reset: vi.fn(),
  isPending: false,
  error: null as Error | null,
};
const agree = {
  mutate: vi.fn(),
  reset: vi.fn(),
  isPending: false,
  error: null as Error | null,
};

vi.mock('@/features/member/member-queries', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@/features/member/member-queries')
  >()),
  useWithdrawAiTransfer: () => withdraw,
  useAgreeTerms: () => agree,
}));

function termsAgreements(agreed: boolean) {
  return termsAgreementsSchema.parse({
    agreements: [
      {
        type: 'AI_TRANSFER',
        required: false,
        version: '1',
        agreed,
        agreedAt: '2026-12-12T03:00:00Z',
      },
    ],
  });
}

function renderSettings({ agreed = true } = {}) {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    memberQueries.termsAgreements().queryKey,
    termsAgreements(agreed),
  );
  render(
    <QueryClientProvider client={queryClient}>
      <ConsentSettings />
    </QueryClientProvider>,
  );
  return queryClient;
}

// jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다(공용 Dialog 테스트와 같음)
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
  withdraw.mutate.mockClear();
  agree.mutate.mockClear();
  withdraw.error = null;
  agree.error = null;
});

describe('ConsentSettings', () => {
  it('동의함과 동의한 날을 보여 주고, [동의 철회하기]가 철회 창을 연다', async () => {
    renderSettings();

    expect(screen.getByText('동의함')).toBeInTheDocument();
    expect(screen.getByText('2026.12.12')).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: /동의 철회하기/ }),
    );
    expect(
      screen.getByRole('dialog', { name: '외부 AI 전송 동의를 철회할까요?' }),
    ).toBeInTheDocument();
  });

  it('철회 창의 설명 줄이 창 설명으로 읽힌다', async () => {
    renderSettings();

    await userEvent.click(
      screen.getByRole('button', { name: /동의 철회하기/ }),
    );

    expect(
      screen.getByRole('dialog', { name: '외부 AI 전송 동의를 철회할까요?' }),
    ).toHaveAccessibleDescription(
      expect.stringContaining(
        '새 링크 저장과 챗봇 질문을 쓸 수 없어요. 정리 중인 정보는 정리가 멈춰요.',
      ),
    );
  });

  it('철회 창의 [철회하기]는 철회를 보내고, [취소]는 창을 닫는다', async () => {
    renderSettings();
    await userEvent.click(
      screen.getByRole('button', { name: /동의 철회하기/ }),
    );
    const dialog = screen.getByRole('dialog', {
      name: '외부 AI 전송 동의를 철회할까요?',
    });

    await userEvent.click(
      within(dialog).getByRole('button', { name: '철회하기' }),
    );
    expect(withdraw.mutate).toHaveBeenCalledOnce();

    await userEvent.click(within(dialog).getByRole('button', { name: '취소' }));
    expect(
      screen.queryByRole('dialog', {
        name: '외부 AI 전송 동의를 철회할까요?',
      }),
    ).not.toBeInTheDocument();
  });

  it('철회함이면 [다시 동의하기] — 창의 [동의하기]가 외부 AI 전송 동의를 보낸다', async () => {
    renderSettings({ agreed: false });

    expect(screen.getByText('철회함')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: /다시 동의하기/ }),
    );
    const dialog = screen.getByRole('dialog', {
      name: '외부 AI 전송에 다시 동의할까요?',
    });

    await userEvent.click(
      within(dialog).getByRole('button', { name: '동의하기' }),
    );
    expect(agree.mutate).toHaveBeenCalledWith(
      ['AI_TRANSFER'],
      expect.anything(),
    );
  });

  it('창이 닫히기 전에 동의 상태를 다시 받아도 열린 창은 철회 창 문구를 지킨다', async () => {
    const queryClient = renderSettings();
    await userEvent.click(
      screen.getByRole('button', { name: /동의 철회하기/ }),
    );

    // 철회 훅이 창 닫기 전에 동의 상태를 다시 받아 온 때 — 캐시 알림은 다음 틱에 그려져 기다린다
    queryClient.setQueryData(
      memberQueries.termsAgreements().queryKey,
      termsAgreements(false),
    );

    expect(await screen.findByText('철회함')).toBeInTheDocument();
    const dialog = screen.getByRole('dialog', {
      name: '외부 AI 전송 동의를 철회할까요?',
    });
    expect(
      within(dialog).getByRole('button', { name: '철회하기' }),
    ).toBeInTheDocument();
  });

  it('저장이 실패하면 창 안에 실패 문구를 띄운다', async () => {
    withdraw.error = new Error('연결 실패');
    renderSettings();
    await userEvent.click(
      screen.getByRole('button', { name: /동의 철회하기/ }),
    );

    const dialog = screen.getByRole('dialog', {
      name: '외부 AI 전송 동의를 철회할까요?',
    });
    expect(within(dialog).getByRole('alert')).toHaveTextContent('연결 실패');
  });
});
