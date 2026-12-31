// 잡으려는 실패: 오늘 다시 정리 횟수를 다 썼거나 하루 한도로 실패한 날인데 [다시 정리하기]가 보이는 것,
// 남은 횟수를 받지 못했다고 다시 정리까지 막히는 것, 쓴 메모가 저장 실패나 [취소] 없이 사라지는 것,
// 메모 칸을 눌렀는데 [취소] · [저장]이 없거나 [취소] 뒤에 키보드가 남는 것, 200자 안내가 키보드에 가리는 것, 빈칸뿐인 메모를 보내는 것,
// 동의를 철회했는데 안내 창 없이 요청을 보내거나 아무 반응이 없는 것(#453),
// 다시 정리 요청이 실패했는데 알리지 않는 것(#368)
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { AttentionMemoGroup } from '@/features/collection/components/AttentionMemoGroup';
import { AttentionRetryGroup } from '@/features/collection/components/AttentionRetryGroup';
import { MEMO_LIMIT_ERROR } from '@/features/collection/utils';
import { ApiError } from '@/lib/api/api-error';
import { attentionItemSchema } from '@/lib/api/get-attention-items.schema';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { itemQueries } from '@/lib/query/item-queries';

interface Callbacks {
  onSuccess: () => void;
  onError: (error: Error) => void;
}

const { retryItem, updateMemo } = vi.hoisted(() => ({
  retryItem: vi.fn<(itemId: number, options: Partial<Callbacks>) => void>(),
  updateMemo: vi.fn<(memo: string | null) => Promise<unknown>>(),
}));
vi.mock('@/lib/query/item-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useRetryItem: () => ({ mutate: retryItem, isPending: false }),
}));
vi.mock('@/features/collection/collection-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useUpdateItemMemo: () => ({
    mutateAsyncOnce: updateMemo,
    isPending: false,
  }),
}));
// 한도를 심지 않은 시험에서는 응답 없이 멈춰 둔다
vi.mock('@/lib/api/item-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getImportLimits: () => new Promise(() => {}),
}));

const onConsentRequired = vi.fn();
const onRetryStarted = vi.fn();
const onRetryFailed = vi.fn();
const onRetryAll = vi.fn();
const onSaved = vi.fn();
const onSaveFailed = vi.fn();

const consentError = new ApiError({
  kind: 'http',
  message: '실패',
  url: '/api/v1/items/7',
  status: 403,
  code: 'AUTH_TERMS_AGREEMENT_REQUIRED',
});

beforeEach(() => {
  vi.clearAllMocks();
});

function item(retry: z.input<typeof attentionItemSchema>['retry']) {
  return attentionItemSchema.parse({
    card: {
      itemId: 7,
      cardType: 'C',
      title: null,
      thumbnailUrl: null,
      platform: 'OTHER',
      platformName: '브런치',
      originalUrl: 'https://brunch.co.kr/7',
      savedAt: '2026-12-27T03:00:00Z',
      memo: null,
      confirmed: false,
      bookmarked: false,
      itemType: 'LINK',
      category: { code: 'ETC', name: '기타' },
      processStatus: 'FAILED',
    },
    failReason: 'TEMPORARY',
    retry,
  });
}

const shared = {
  count: 1,
  now: new Date('2026-12-28T12:00:00+09:00'),
  onConsentRequired,
};

function renderRetry({
  retry = 'AVAILABLE',
  used = 1,
  isConsentWithdrawn = false,
  isRetryingAll = false,
}: {
  retry?: z.input<typeof attentionItemSchema>['retry'];
  /** null 이면 한도를 아직 받지 못했다 */
  used?: number | null;
  isConsentWithdrawn?: boolean;
  isRetryingAll?: boolean;
}) {
  const client = makeQueryClient();
  if (used !== null) {
    const resetAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const daily = { limit: 5, used, resetAt };
    client.setQueryData(
      itemQueries.limits().queryKey,
      getImportLimitsSchema.parse({
        save: daily,
        retry: daily,
        reclassify: daily,
      }),
    );
  }
  render(
    <QueryClientProvider client={client}>
      <AttentionRetryGroup
        {...shared}
        cards={[{ item: item(retry), leaving: null }]}
        isConsentWithdrawn={isConsentWithdrawn}
        onRetryStarted={onRetryStarted}
        onRetryFailed={onRetryFailed}
        onRetryAll={onRetryAll}
        isRetryingAll={isRetryingAll}
        isRetryAllDisabled={false}
      />
    </QueryClientProvider>,
  );
}

const retryButton = () =>
  screen.queryByRole('button', { name: '다시 정리하기' });
const retryAllButton = () =>
  screen.queryByRole('button', { name: '전체 다시 정리' });

describe('AttentionRetryGroup', () => {
  it('남은 횟수를 보이고, 누르면 그 저장물을 다시 정리한다', async () => {
    renderRetry({ used: 1 });

    expect(screen.getByText('오늘 4회 남음')).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', { name: '다시 정리하기' }),
    );
    expect(retryItem).toHaveBeenCalledExactlyOnceWith(7, expect.anything());
  });

  it('오늘 횟수를 다 쓰면 버튼을 모두 숨기고 알린다', () => {
    renderRetry({ used: 5 });

    expect(screen.getByText(/오늘 횟수를 모두 썼어요/)).toBeVisible();
    expect(retryButton()).not.toBeInTheDocument();
    expect(retryAllButton()).not.toBeInTheDocument();
  });

  it('마지막 횟수로 모두 다시 정리하는 동안에는 끝날 때까지 로딩 표시를 둔다', () => {
    renderRetry({ retry: 'IN_PROGRESS', used: 5, isRetryingAll: true });

    expect(screen.getByRole('button', { name: '전체 정리 중' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '정리 중' })).toBeDisabled();
  });

  it('하루 한도로 실패한 날에는 그 카드의 버튼만 숨긴다', () => {
    renderRetry({ retry: 'WAIT_NEXT_DAY' });

    expect(retryButton()).not.toBeInTheDocument();
    expect(retryAllButton()).toBeEnabled();
  });

  it('다시 정리하는 중이면 누를 수 없다', () => {
    renderRetry({ retry: 'IN_PROGRESS' });

    expect(screen.getByRole('button', { name: '정리 중' })).toBeDisabled();
  });

  it('남은 횟수를 받지 못해도 다시 정리할 수 있다', () => {
    renderRetry({ used: null });

    expect(retryButton()).toBeEnabled();
    expect(retryAllButton()).toBeEnabled();
  });

  it('동의를 철회했으면 요청하지 않고 안내 창을 띄운다', async () => {
    renderRetry({ isConsentWithdrawn: true });

    await userEvent.click(
      screen.getByRole('button', { name: '다시 정리하기' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: '전체 다시 정리' }),
    );

    expect(onConsentRequired).toHaveBeenCalledTimes(2);
    expect(retryItem).not.toHaveBeenCalled();
    expect(onRetryAll).not.toHaveBeenCalled();
  });

  it('모르고 보냈다가 동의로 막혀도 안내 창을 띄운다', async () => {
    retryItem.mockImplementation((_itemId, { onError }) => {
      if (onError !== undefined) onError(consentError);
    });
    renderRetry({});

    await userEvent.click(
      screen.getByRole('button', { name: '다시 정리하기' }),
    );

    expect(onConsentRequired).toHaveBeenCalledOnce();
    expect(onRetryFailed).not.toHaveBeenCalled();
  });

  it('요청이 실패하면 알린다', async () => {
    retryItem.mockImplementation((_itemId, { onError }) => {
      if (onError !== undefined)
        onError(ApiError.fromNetwork(new TypeError('끊김'), '/retry'));
    });
    renderRetry({});

    await userEvent.click(
      screen.getByRole('button', { name: '다시 정리하기' }),
    );

    expect(onRetryFailed).toHaveBeenCalledOnce();
    expect(onConsentRequired).not.toHaveBeenCalled();
  });
});

function renderMemo(isConsentWithdrawn = false) {
  render(
    <QueryClientProvider client={makeQueryClient()}>
      <AttentionMemoGroup
        {...shared}
        cards={[{ item: item('HIDDEN'), leaving: null }]}
        isConsentWithdrawn={isConsentWithdrawn}
        onSaved={onSaved}
        onSaveFailed={onSaveFailed}
      />
    </QueryClientProvider>,
  );
  return screen.getByRole('textbox', { name: 'https://brunch.co.kr/7 메모' });
}

describe('AttentionMemoGroup', () => {
  const saveButton = () => screen.queryByRole('button', { name: '저장' });
  /** 누르기만 한다 — 버튼을 눌러도 포커스가 칸에 남는 휴대폰에서는 키보드가 저절로 내려가지 않는다 */
  const press = (name: string) =>
    fireEvent.click(screen.getByRole('button', { name }));

  it('칸을 누르면 [취소] · [저장]이 나오고, 쓴 것 없이 벗어나면 도로 들어간다', async () => {
    const field = renderMemo();
    expect(saveButton()).not.toBeInTheDocument();

    await userEvent.click(field);
    expect(screen.getByRole('button', { name: '취소' })).toBeEnabled();
    expect(saveButton()).toBeDisabled();

    await userEvent.click(document.body);
    expect(saveButton()).not.toBeInTheDocument();
  });

  it('저장하면 키보드를 내리고 결과를 알린다', async () => {
    const result = { memo: '거실', classification: 'STARTED' };
    updateMemo.mockResolvedValue(result);
    const field = renderMemo();

    await userEvent.type(field, '거실');
    press('저장');

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(updateMemo).toHaveBeenCalledExactlyOnceWith('거실');
    expect(onSaved).toHaveBeenCalledExactlyOnceWith(result);
    expect(field).not.toHaveFocus();
  });

  it('[취소]를 누르면 쓴 글을 비우고 쓰기를 끝낸다', async () => {
    const field = renderMemo();

    await userEvent.type(field, '거실');
    press('취소');

    expect(field).toHaveValue('');
    expect(field).not.toHaveFocus();
    expect(saveButton()).not.toBeInTheDocument();
    expect(updateMemo).not.toHaveBeenCalled();
  });

  it('빈칸뿐이면 저장할 수 없고, 칸을 벗어나도 쓴 것이 남는다', async () => {
    const field = renderMemo();

    await userEvent.type(field, '  ');
    await userEvent.click(document.body);

    expect(saveButton()).toBeDisabled();
    expect(field).toHaveValue('  ');
  });

  it('200자에 닿으면 알리고, 그 안내까지 보이게 올린다', () => {
    // jsdom 에는 scrollIntoView 가 없다
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const field = renderMemo();
    field.focus();

    fireEvent.change(field, { target: { value: '가'.repeat(200) } });

    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollIntoView.mock.contexts[0]).toContainElement(
      screen.getByText(MEMO_LIMIT_ERROR),
    );
  });

  it('저장하지 못하면 쓴 글을 그대로 두고 알린다', async () => {
    updateMemo.mockRejectedValue(new Error('네트워크'));
    const field = renderMemo();

    await userEvent.type(field, '거실');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));

    expect(field).toHaveValue('거실');
    expect(onSaveFailed).toHaveBeenCalledOnce();
  });

  it('동의를 철회했으면 칸을 누를 때 안내 창을 띄우고 쓰지 못한다', async () => {
    const field = renderMemo(true);

    await userEvent.click(field);

    expect(onConsentRequired).toHaveBeenCalledOnce();
    expect(field).toHaveAttribute('readonly');
    expect(field).not.toHaveFocus();
    expect(saveButton()).not.toBeInTheDocument();
  });
});
