// 잡으려는 실패: 정리 실패 상세의 [다시 정리하기]가 눌러야 할 때 막히거나(AVAILABLE) 막혀야 할 때 눌리는 것(한도 · 다시 정리 중),
// 누르면 그 저장물로 다시 정리를 보내지 않는 것, 원문 접근 제한에 버튼이 생기는 것, 남은 횟수를 한도와 다르게 세는 것,
// 동의를 철회한 동안 다시 정리를 보내거나 안내 창을 띄우지 않는 것, 모르고 보낸 다시 정리가 동의 403 으로 막혀도 안내 창을 띄우지 않는 것,
// 카테고리 없는 저장물을 다시 정리했는데 정리 전이 된 상세에 남는 것(가져오기로 가야 함), 카테고리 있는 저장물이 상세를 떠나는 것,
// 정리 실패 저장물의 메모 자동 분류 중에 실패 안내 · [다시 정리하기]가 남거나 남은 횟수가 보이는 것(시안 2982:47152, #266).
// 한도는 캐시에 심고 다시 정리 뮤테이션 훅만 흉내 낸다 (C-35)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { CollectionItemDetailStatus } from '@/features/collection/components/CollectionItemDetailStatus';
import { ApiError } from '@/lib/api/api-error';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { itemQueries } from '@/lib/query/item-queries';
import { ROUTES } from '@/lib/routes';

const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));

const { retry } = vi.hoisted(() => ({
  retry: { mutate: vi.fn(), isPending: false },
}));

vi.mock('@/lib/query/item-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useRetryItem: () => retry,
}));

// 심어 둔 한도를 그대로 보도록 다시 받는 요청은 응답 없이 멈춰 둔다
vi.mock('@/lib/api/item-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getImportLimits: () => new Promise(() => {}),
}));

const RESET_AT = '2026-12-12T15:00:00Z';

const onConsentRequired = vi.fn();

function renderStatus(
  patch: Partial<z.input<typeof getItemSchema>>,
  consentWithdrawn = false,
) {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    itemQueries.limits().queryKey,
    getImportLimitsSchema.parse({
      save: { used: 0, limit: 20, resetAt: RESET_AT },
      retry: { used: 1, limit: 5, resetAt: RESET_AT },
      reclassify: { used: 0, limit: 5, resetAt: RESET_AT },
    }),
  );
  const item = getItemSchema.parse({
    itemId: 7,
    title: '주말 브런치 맛집 정리',
    thumbnailUrl: null,
    platform: 'BLOG',
    platformName: '블로그',
    savedAt: '2026-12-12T03:00:00Z',
    originalUrl: 'https://example.com/post',
    confirmed: false,
    bookmarked: false,
    memo: null,
    category: null,
    processStatus: 'FAILED',
    failReason: 'TEMPORARY',
    retry: 'AVAILABLE',
    linkOnly: false,
    reclassify: 'HIDDEN',
    reclassifyResult: null,
    ...patch,
  } satisfies z.input<typeof getItemSchema>);
  render(
    <QueryClientProvider client={queryClient}>
      <CollectionItemDetailStatus
        item={item}
        embedFailed={false}
        consentWithdrawn={consentWithdrawn}
        onConsentRequired={onConsentRequired}
      />
    </QueryClientProvider>,
  );
}

describe('CollectionItemDetailStatus', () => {
  beforeEach(() => {
    retry.mutate.mockReset();
    retry.isPending = false;
    onConsentRequired.mockReset();
    replace.mockReset();
  });

  it('다시 정리할 수 있으면 [다시 정리하기]가 그 저장물로 다시 정리를 보낸다', async () => {
    renderStatus({});

    const button = screen.getByRole('button', { name: /다시 정리하기/ });
    expect(button).toBeEnabled();
    expect(button).toHaveTextContent('오늘 4회 남음');
    await userEvent.click(button);
    expect(retry.mutate).toHaveBeenCalledExactlyOnceWith(7, expect.anything());
  });

  it('동의를 철회한 동안은 다시 정리를 보내지 않고 안내 창을 띄운다', async () => {
    renderStatus({}, true);

    await userEvent.click(
      screen.getByRole('button', { name: /다시 정리하기/ }),
    );
    expect(retry.mutate).not.toHaveBeenCalled();
    expect(onConsentRequired).toHaveBeenCalledOnce();
  });

  it('모르고 보낸 다시 정리가 동의 403 으로 막히면 안내 창을 띄운다', async () => {
    retry.mutate.mockImplementation(
      (_: number, { onError }: { onError: (error: Error) => void }) =>
        onError(
          new ApiError({
            kind: 'http',
            message: '동의 필요',
            url: '/api/v1/import/items/7/retry',
            status: 403,
            code: 'AUTH_TERMS_AGREEMENT_REQUIRED',
          }),
        ),
    );
    renderStatus({});

    await userEvent.click(
      screen.getByRole('button', { name: /다시 정리하기/ }),
    );
    expect(onConsentRequired).toHaveBeenCalledOnce();
  });

  it('카테고리 없는 저장물을 다시 정리하면 상세를 닫고 가져오기 탭으로 간다', async () => {
    retry.mutate.mockImplementation(
      (_: number, { onSuccess }: { onSuccess: () => void }) => onSuccess(),
    );
    renderStatus({ category: null });

    await userEvent.click(
      screen.getByRole('button', { name: /다시 정리하기/ }),
    );
    expect(replace).toHaveBeenCalledExactlyOnceWith(ROUTES.import);
  });

  it('카테고리 있는 저장물을 다시 정리하면 상세에 남는다', async () => {
    retry.mutate.mockImplementation(
      (_: number, { onSuccess }: { onSuccess: () => void }) => onSuccess(),
    );
    renderStatus({ category: { code: 'DESIGN', name: '디자인·아이디어' } });

    await userEvent.click(
      screen.getByRole('button', { name: /다시 정리하기/ }),
    );
    expect(retry.mutate).toHaveBeenCalledOnce();
    expect(replace).not.toHaveBeenCalled();
  });

  it.each(['WAIT_NEXT_DAY', 'LIMIT_REACHED'] as const)(
    '한도에 걸리면(%s) [다시 정리하기]를 누를 수 없다',
    (state) => {
      renderStatus({ failReason: 'DAILY_LIMIT', retry: state });

      expect(
        screen.getByRole('button', { name: /다시 정리하기/ }),
      ).toBeDisabled();
    },
  );

  it('카테고리 있는 저장물을 다시 정리하는 동안은 누를 수 없고 분류 중으로 보인다', () => {
    renderStatus({
      category: { code: 'DESIGN', name: '디자인·아이디어' },
      retry: 'IN_PROGRESS',
    });

    const button = screen.getByRole('button', { name: /분류 중/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('다시 정리를 보내는 동안은 다시 누를 수 없다', () => {
    retry.isPending = true;
    renderStatus({});

    expect(screen.getByRole('button', { name: /분류 중/ })).toBeDisabled();
  });

  it('메모 자동 분류 중에는 실패 안내와 [다시 정리하기] 대신 분류 중 안내와 누를 수 없는 [분류 중]을 보인다', async () => {
    renderStatus({ memo: '주말에 갈 곳', reclassify: 'IN_PROGRESS' });

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(
      '메모를 바탕으로 카테고리를 분류하고 있어요.',
    );
    expect(status).not.toHaveTextContent('일시적인 오류');
    expect(
      screen.queryByRole('button', { name: /다시 정리하기/ }),
    ).not.toBeInTheDocument();
    const button = screen.getByRole('button', { name: /분류 중/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).not.toHaveTextContent('회 남음');
    await userEvent.click(button);
    expect(retry.mutate).not.toHaveBeenCalled();
  });

  it('동의를 철회한 동안의 메모 자동 분류 중에도 [분류 중]은 안내 창을 띄우지 않는다', async () => {
    renderStatus({ memo: '주말에 갈 곳', reclassify: 'IN_PROGRESS' }, true);

    await userEvent.click(screen.getByRole('button', { name: /분류 중/ }));
    expect(onConsentRequired).not.toHaveBeenCalled();
  });

  it('원문 접근 제한에는 [다시 정리하기]가 없다', () => {
    renderStatus({ failReason: 'ACCESS_DENIED', retry: 'HIDDEN' });

    expect(screen.getByRole('status')).toHaveTextContent(
      '원문 정보를 가져올 수 없어요.',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
