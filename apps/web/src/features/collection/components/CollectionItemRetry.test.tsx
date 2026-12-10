// 잡으려는 실패: 카테고리 없는 저장물을 다시 정리했는데, 공용 훅이 상세를 다시 받는 사이 정리 전 상세가 [다시 정리하기]를 빼
// 상세가 넘긴 가져오기 탭 이동 콜백이 불리지 않는 것(#191), 카테고리 있는 저장물이 상세를 다시 받지 않거나 상세를 떠나는 것.
// 진짜 다시 정리 훅 · 상세 쿼리를 쓰고 API 만 흉내 낸다 — 뮤테이션 훅을 흉내 내면 버튼이 빠지는 순서를 못 잡는다 (C-46)
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionItemDetailStatus } from '@/features/collection/components/CollectionItemDetailStatus';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { retryItemSchema } from '@/lib/api/retry-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { ROUTES } from '@/lib/routes';

const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));

const { api } = vi.hoisted(() => ({
  api: { retryItem: vi.fn(), getItem: vi.fn() },
}));

// 남은 횟수는 따로 받는 한도라 응답 없이 멈춰 둔다
vi.mock('@/lib/api/item-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  retryItem: api.retryItem,
  getImportLimits: () => new Promise(() => {}),
}));

vi.mock('@/features/collection/collection-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getItem: api.getItem,
}));

const ITEM_ID = 7;
const RESET_AT = '2026-12-12T15:00:00Z';

function detail(patch: Partial<z.input<typeof getItemSchema>>) {
  return getItemSchema.parse({
    itemId: ITEM_ID,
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
}

const retryResult = retryItemSchema.parse({
  item: {
    itemId: ITEM_ID,
    originalUrl: 'https://example.com/post',
    title: '주말 브런치 맛집 정리',
    platform: 'BLOG',
    platformName: '블로그',
    chip: 'PENDING',
    failReason: null,
    retryable: false,
    requestedAt: '2026-12-12T03:00:00Z',
    savedAt: '2026-12-12T03:00:00Z',
    memoNeeded: false,
    reclassifying: false,
    inCollection: false,
  },
  retryLimit: { used: 2, limit: 5, resetAt: RESET_AT },
});

/** 상세처럼 쿼리에서 받은 저장물로 상태 칸을 그린다 — 다시 받은 상세가 버튼을 빼면 [다시 정리하기]도 사라진다 */
function DetailStatus() {
  const { data } = useQuery(collectionQueries.detail(ITEM_ID));
  if (data === undefined) return null;
  return (
    <CollectionItemDetailStatus
      item={data}
      embedFailed={false}
      consentWithdrawn={false}
      onConsentRequired={vi.fn()}
    />
  );
}

/** 지금 상세(`before`)를 캐시에 심고, 다시 받으면 `after` 가 오게 한다 */
function renderRetry(
  before: ReturnType<typeof detail>,
  after: ReturnType<typeof detail>,
) {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(collectionQueries.detail(ITEM_ID).queryKey, before);
  api.getItem.mockResolvedValue(after);
  api.retryItem.mockResolvedValue(retryResult);
  render(
    <QueryClientProvider client={queryClient}>
      <DetailStatus />
    </QueryClientProvider>,
  );
}

describe('CollectionItemRetry — 진짜 다시 정리 훅', () => {
  beforeEach(() => {
    replace.mockReset();
    api.retryItem.mockReset();
    api.getItem.mockReset();
  });

  it('카테고리가 없으면 상세를 다시 받기 전에 가져오기 탭으로 간다 — 정리 전 상세가 버튼을 빼도 이동이 빠지지 않는다', async () => {
    renderRetry(
      detail({ category: null }),
      detail({ processStatus: 'PENDING', failReason: null, retry: 'HIDDEN' }),
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: '다시 정리하기' }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith(ROUTES.import));
    // TanStack 은 변수 뒤에 뮤테이션 정보를 하나 더 넘긴다
    expect(api.retryItem.mock.calls).toEqual([[ITEM_ID, expect.anything()]]);
    // 상세는 낡았다고만 두고 기다려 다시 받지 않는다
    expect(api.getItem).not.toHaveBeenCalled();
  });

  it('카테고리가 있으면 상세를 다시 받아 "분류 중"으로 이어지고 상세에 머문다', async () => {
    const category = { code: 'PLACE' as const, name: '맛집·장소' };
    renderRetry(
      detail({ category }),
      detail({ category, retry: 'IN_PROGRESS' }),
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: '다시 정리하기' }));

    await waitFor(() => expect(api.getItem).toHaveBeenCalled());
    expect(
      await screen.findByRole('button', { name: '분류 중' }),
    ).toBeDisabled();
    expect(replace).not.toHaveBeenCalled();
  });
});
