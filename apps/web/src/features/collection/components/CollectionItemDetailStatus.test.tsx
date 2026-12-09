// 잡으려는 실패: 정리 실패 상세의 [다시 정리하기]가 눌러야 할 때 막히거나(AVAILABLE) 막혀야 할 때 눌리는 것(한도 · 다시 정리 중),
// 누르면 그 저장물로 다시 정리를 보내지 않는 것, 원문 접근 제한에 버튼이 생기는 것, 남은 횟수를 한도와 다르게 세는 것.
// 한도는 캐시에 심고 다시 정리 뮤테이션 훅만 흉내 낸다 (C-35)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { getItemSchema } from '@/features/collection/api/get-item.schema';
import { CollectionItemDetailStatus } from '@/features/collection/components/CollectionItemDetailStatus';
import { getImportLimitsSchema } from '@/features/import/api/get-import-limits.schema';
import { importQueries } from '@/features/import/import-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';

const { retry } = vi.hoisted(() => ({
  retry: { mutate: vi.fn(), isPending: false },
}));

vi.mock('@/features/import/import-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useRetryItem: () => retry,
}));

// 심어 둔 한도를 그대로 보도록 다시 받는 요청은 응답 없이 멈춰 둔다
vi.mock('@/features/import/import-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getImportLimits: () => new Promise(() => {}),
}));

const RESET_AT = '2026-12-12T15:00:00Z';

function renderStatus(patch: Partial<z.input<typeof getItemSchema>>) {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    importQueries.limits().queryKey,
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
      <CollectionItemDetailStatus item={item} embedFailed={false} />
    </QueryClientProvider>,
  );
}

describe('CollectionItemDetailStatus', () => {
  beforeEach(() => {
    retry.mutate.mockReset();
    retry.isPending = false;
  });

  it('다시 정리할 수 있으면 [다시 정리하기]가 그 저장물로 다시 정리를 보낸다', async () => {
    renderStatus({});

    const button = screen.getByRole('button', { name: /다시 정리하기/ });
    expect(button).toBeEnabled();
    expect(button).toHaveTextContent('오늘 4회 남음');
    await userEvent.click(button);
    expect(retry.mutate).toHaveBeenCalledExactlyOnceWith(7);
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

  it('원문 접근 제한에는 [다시 정리하기]가 없다', () => {
    renderStatus({ failReason: 'ACCESS_DENIED', retry: 'HIDDEN' });

    expect(screen.getByRole('status')).toHaveTextContent(
      '원문 정보를 가져올 수 없어요.',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
