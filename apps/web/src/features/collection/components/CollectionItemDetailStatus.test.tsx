// 잡으려는 실패: [다시 정리하기]를 눌러야 할 때 막히거나 막혀야 할 때(오늘은 불가 · 다시 정리 중) 눌리는 것,
// 누르면 그 저장물로 다시 정리를 보내지 않는 것, 보내는 동안 다시 눌리는 것,
// 동의를 철회한 동안 다시 정리를 보내거나 안내 창을 띄우지 않는 것, 모르고 보낸 요청이 동의 403 으로 막혀도 안내 창을 띄우지 않는 것.
// 연결이 끊기거나 서버 오류로 실패했는데 알리지 않는 것, 한도 소진처럼 화면이 바뀌는 실패까지 알리는 것(#368).
// 어느 상태에 무엇을 보일지는 `utils.test.ts` 의 detailStatus 가 본다. 다시 정리 뮤테이션 훅만 흉내 낸다 (C-35)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { CollectionItemDetailStatus } from '@/features/collection/components/CollectionItemDetailStatus';
import { ApiError } from '@/lib/api/api-error';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

interface RetryOptions {
  onError: (error: Error) => void;
}

const { retry } = vi.hoisted(() => ({
  retry: {
    mutate: vi.fn<(itemId: number, options: RetryOptions) => void>(),
    isPending: false,
  },
}));
vi.mock('@/lib/query/item-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useRetryItem: () => retry,
}));

const onConsentRequired = vi.fn();
const onNotify = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  retry.isPending = false;
});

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
  render(
    <QueryClientProvider client={makeQueryClient()}>
      <CollectionItemDetailStatus
        item={item}
        consentWithdrawn={consentWithdrawn}
        onConsentRequired={onConsentRequired}
        onNotify={onNotify}
      />
    </QueryClientProvider>,
  );
}

const retryButton = () => screen.getByRole('button', { name: '다시 정리하기' });

describe('CollectionItemDetailStatus', () => {
  it('다시 정리할 수 있으면 누른 저장물로 보낸다', async () => {
    renderStatus();

    expect(screen.getByRole('status')).toHaveTextContent(
      '정보를 정리하지 못했어요.',
    );
    await userEvent.click(retryButton());
    expect(retry.mutate).toHaveBeenCalledExactlyOnceWith(7, expect.anything());
  });

  it.each([
    { name: '서버가 다시 정리 중', retryState: 'IN_PROGRESS', pending: false },
    { name: '요청을 보내는 중', retryState: 'AVAILABLE', pending: true },
  ] as const)('$name 이면 누를 수 없다', ({ retryState, pending }) => {
    retry.isPending = pending;
    renderStatus({ retry: retryState });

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

    expect(retry.mutate).not.toHaveBeenCalled();
    expect(onConsentRequired).toHaveBeenCalledOnce();
  });

  it('모르고 보냈다가 동의 403 으로 막히면 안내 창을 띄운다', async () => {
    retry.mutate.mockImplementation((_itemId, { onError }) =>
      onError(
        new ApiError({
          kind: 'http',
          message: '실패',
          url: '/api/v1/import/items/7/retry',
          status: 403,
          code: 'AUTH_TERMS_AGREEMENT_REQUIRED',
        }),
      ),
    );
    renderStatus();

    await userEvent.click(retryButton());

    expect(onConsentRequired).toHaveBeenCalledOnce();
    expect(onNotify).not.toHaveBeenCalled();
  });

  it('요청이 실패하면 토스트로 알리고 안내와 버튼은 그대로 둔다', async () => {
    retry.mutate.mockImplementation((_itemId, { onError }) =>
      onError(ApiError.fromNetwork(new TypeError('끊김'), '/retry')),
    );
    renderStatus();

    await userEvent.click(retryButton());

    expect(onNotify).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: '잠시 후 다시 시도해 주세요.' }),
    );
    expect(screen.getByText('정보를 정리하지 못했어요.')).toBeVisible();
    expect(retryButton()).toBeEnabled();
  });
});
