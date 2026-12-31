// 잡으려는 실패: [다시 정리하기]를 눌러야 할 때 막히거나 막혀야 할 때(오늘은 불가 · 다시 정리 중) 눌리는 것,
// 누르면 그 저장물로 다시 정리를 보내지 않는 것, 보내는 동안 다시 눌리는 것,
// 동의를 철회한 동안 다시 정리를 보내거나 안내 창을 띄우지 않는 것, 모르고 보낸 요청이 동의 403 으로 막혀도 안내 창을 띄우지 않는 것.
// 연결이 끊기거나 서버 오류로 실패했는데 알리지 않는 것, 한도 소진처럼 화면이 바뀌는 실패까지 알리는 것(#368), 누르고 떠난 사이 실패하면 알리지 않는 것.
// 어느 상태에 무엇을 보일지는 `utils.test.ts` 의 detailStatus 가 본다. 다시 정리 요청만 흉내 낸다 (C-35)
import { Activity } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { CollectionItemDetailStatus } from '@/features/collection/components/CollectionItemDetailStatus';
import { ApiError } from '@/lib/api/api-error';
import { getItemSchema } from '@/lib/api/get-item.schema';
import type { RetryItemResult } from '@/lib/api/retry-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

const { retryItem } = vi.hoisted(() => ({
  retryItem: vi.fn<(itemId: number) => Promise<RetryItemResult>>(),
}));
vi.mock('@/lib/api/item-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  retryItem,
}));

const onConsentRequired = vi.fn();
const onNotify = vi.fn();

beforeEach(() => vi.resetAllMocks());

const refused = (status: number, code: string) =>
  new ApiError({
    kind: 'http',
    message: '실패',
    url: '/api/v1/items/7/retry',
    status,
    code,
  });
const disconnected = () =>
  ApiError.fromNetwork(new TypeError('끊김'), '/retry');

function renderStatus(
  patch: Partial<z.input<typeof getItemSchema>> = {},
  consentWithdrawn = false,
) {
  const item = getItemSchema.parse({
    itemId: 7,
    title: '주말 브런치 맛집 정리',
    thumbnailUrl: null,
    platform: 'BLOG',
    platformName: '블로그',
    savedAt: '2026-12-12T03:00:00Z',
    originalUrl: 'https://example.com/post',
    confirmed: true,
    bookmarked: false,
    memo: null,
    category: { code: 'ETC', name: '기타' },
    processStatus: 'FAILED',
    failReason: 'TEMPORARY',
    retry: 'AVAILABLE',
    linkOnly: false,
    reclassify: 'HIDDEN',
    reclassifyResult: null,
    ...patch,
  } satisfies z.input<typeof getItemSchema>);
  const client = makeQueryClient();
  const status = (mode: 'visible' | 'hidden') => (
    <QueryClientProvider client={client}>
      <Activity mode={mode}>
        <CollectionItemDetailStatus
          item={item}
          consentWithdrawn={consentWithdrawn}
          onConsentRequired={onConsentRequired}
          onNotify={onNotify}
        />
      </Activity>
    </QueryClientProvider>
  );
  const view = render(status('visible'));
  /** 다른 화면으로 떠난다 — Next 는 화면을 지우지 않고 숨긴다 */
  return { leave: () => view.rerender(status('hidden')) };
}

const retryButton = () => screen.getByRole('button', { name: '다시 정리하기' });

describe('CollectionItemDetailStatus', () => {
  it('다시 정리할 수 있으면 누른 저장물로 보내고, 보내는 동안 다시 누를 수 없다', async () => {
    retryItem.mockReturnValue(new Promise(() => {}));
    renderStatus();
    expect(screen.getByRole('status')).toHaveTextContent(
      '정보를 정리하지 못했어요.',
    );

    await userEvent.click(retryButton());

    expect(retryItem).toHaveBeenCalledOnce();
    expect(retryItem.mock.calls[0]).toContain(7);
    expect(screen.getByRole('status')).toHaveTextContent(
      '정보를 정리하고 있어요.',
    );
    expect(screen.getByRole('button', { name: '정리 중' })).toBeDisabled();
  });

  it('서버가 다시 정리 중이면 누를 수 없다', () => {
    renderStatus({ retry: 'IN_PROGRESS' });

    expect(screen.getByRole('status')).toHaveTextContent(
      '정보를 정리하고 있어요.',
    );
    expect(screen.getByRole('button', { name: '정리 중' })).toBeDisabled();
  });

  it('오늘은 다시 정리할 수 없으면 버튼 없이 알린다', () => {
    renderStatus({ failReason: 'DAILY_LIMIT', retry: 'WAIT_NEXT_DAY' });

    expect(screen.getByRole('status')).toHaveTextContent(
      '정리 한도를 초과해 내일 시도할 수 있어요.',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each([
    { itemType: 'LINK', text: '내용을 읽지 못한 링크예요.' },
    { itemType: 'IMAGE', text: '내용을 읽지 못한 이미지예요.' },
  ])('$itemType 의 내용을 읽지 못했으면 "$text"', ({ itemType, text }) => {
    renderStatus({
      itemType,
      processStatus: 'DONE',
      retry: 'HIDDEN',
      contentUnreadable: true,
    });

    expect(screen.getByRole('status')).toHaveTextContent(text);
  });

  it('동의를 철회했으면 보내지 않고 안내 창을 띄운다', async () => {
    renderStatus({}, true);

    await userEvent.click(retryButton());

    expect(retryItem).not.toHaveBeenCalled();
    expect(onConsentRequired).toHaveBeenCalledOnce();
  });

  it('모르고 보냈다가 동의 403 으로 막히면 안내 창을 띄운다', async () => {
    retryItem.mockRejectedValue(refused(403, 'AUTH_TERMS_AGREEMENT_REQUIRED'));
    renderStatus();

    await userEvent.click(retryButton());

    await waitFor(() => expect(onConsentRequired).toHaveBeenCalledOnce());
    expect(onNotify).not.toHaveBeenCalled();
  });

  it('요청이 실패하면 토스트로 알리고 안내와 버튼은 그대로 둔다', async () => {
    retryItem.mockRejectedValue(disconnected());
    renderStatus();

    await userEvent.click(retryButton());

    await waitFor(() =>
      expect(onNotify).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ message: '잠시 후 다시 시도해 주세요.' }),
      ),
    );
    expect(screen.getByText('정보를 정리하지 못했어요.')).toBeVisible();
    expect(retryButton()).toBeEnabled();
  });

  it('한도 소진은 알리지 않는다 — 다시 받은 화면이 알린다', async () => {
    retryItem.mockRejectedValue(refused(429, 'ITEM_RETRY_LIMIT_EXCEEDED'));
    renderStatus();

    await userEvent.click(retryButton());

    await waitFor(() => expect(retryButton()).toBeEnabled());
    expect(onNotify).not.toHaveBeenCalled();
  });

  it('누르고 떠난 사이 실패해도 알린다', async () => {
    const { promise, reject } = Promise.withResolvers<RetryItemResult>();
    retryItem.mockReturnValue(promise);
    const { leave } = renderStatus();
    await userEvent.click(retryButton());

    leave();
    reject(disconnected());

    await waitFor(() => expect(onNotify).toHaveBeenCalledOnce());
  });
});
