// 잡으려는 실패: 오늘 마지막 다시 정리가 받아들여졌는데 다른 정리 실패 카드의 [다시 정리하기]가 목록을 다시 받을 때까지 켜진 채 남고(#268),
// 다른 저장물 상세도 옛 값으로 남는 것 · 남은 횟수가 있는데 다른 카드 버튼을 끄는 것,
// 받아들여졌는데 상세를 다시 받지 못하면 "정리하지 못했어요"에 멈추는 것.
// 저장 한도가 일주일 단위가 된 뒤 화면을 열어 둔 채 자정을 넘기면 다시 정리 · 재분류의 "오늘 N회 남음"이 어제 값으로 남는 것.
// 진짜 다시 정리 훅과 캐시를 쓰고 API 함수만 흉내 낸다 — 옆 CollectionItemRetry 시험과 같은 경계 (fetch 는 흉내 내지 않는다, C-35)
import type { ReactNode } from 'react';

import {
  type InfiniteData,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import {
  getImportItemsSchema,
  type ImportItemsPage,
} from '@/lib/api/get-import-items.schema';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { getItemSchema } from '@/lib/api/get-item.schema';
import type { importCardSchema } from '@/lib/api/import-card.schema';
import { retryItemSchema } from '@/lib/api/retry-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { collectionKeys, importKeys } from '@/lib/query/item-cache-keys';
import {
  itemQueries,
  LIMIT_RESET_DELAY_MS,
  useRetryItem,
} from '@/lib/query/item-queries';

const { api } = vi.hoisted(() => ({
  api: { getImportLimits: vi.fn(), retryItem: vi.fn() },
}));

vi.mock('@/lib/api/item-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getImportLimits: api.getImportLimits,
  retryItem: api.retryItem,
}));

const PRESSED_ID = 1;
const OTHER_ID = 2;
const RESET_AT = '2026-12-12T15:00:00Z';
const FILTERS = ['ALL', 'UNCLASSIFIED'] as const;

function failedCard(itemId: number) {
  return {
    itemId,
    originalUrl: `https://example.com/${itemId}`,
    title: null,
    platform: 'OTHER',
    platformName: 'example.com',
    chip: 'FAILED',
    failReason: 'TEMPORARY',
    retryable: true,
    requestedAt: '2026-12-12T03:00:00Z',
    savedAt: '2026-12-12T03:00:00Z',
    memoNeeded: false,
    reclassifying: false,
    inCollection: false,
  } satisfies z.input<typeof importCardSchema>;
}

function failedDetail(itemId: number) {
  return getItemSchema.parse({
    itemId,
    title: null,
    thumbnailUrl: null,
    platform: 'OTHER',
    platformName: 'example.com',
    savedAt: '2026-12-12T03:00:00Z',
    originalUrl: `https://example.com/${itemId}`,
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
  } satisfies z.input<typeof getItemSchema>);
}

/** 두 목록에 정리 실패 카드 둘, 다른 저장물 상세를 심고 다시 정리 응답의 한도를 `used` 로 준다 */
async function retryWithUsed(used: number) {
  const client = makeQueryClient();
  for (const filter of FILTERS)
    client.setQueryData(importKeys.items(filter), {
      pages: [
        getImportItemsSchema.parse({
          counts: { all: 2, unclassified: 2 },
          items: [failedCard(PRESSED_ID), failedCard(OTHER_ID)],
          nextCursor: null,
        }),
      ],
      pageParams: [null],
    });
  for (const itemId of [PRESSED_ID, OTHER_ID])
    client.setQueryData(collectionKeys.detail(itemId), failedDetail(itemId));
  api.retryItem.mockResolvedValue(
    retryItemSchema.parse({
      item: {
        ...failedCard(PRESSED_ID),
        chip: 'PENDING',
        failReason: null,
        retryable: false,
      },
      retryLimit: { used, limit: 5, resetAt: RESET_AT },
    }),
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(useRetryItem, { wrapper });

  await act(() => result.current.mutateAsync(PRESSED_ID));
  return client;
}

function otherCardIn(
  client: ReturnType<typeof makeQueryClient>,
  filter: (typeof FILTERS)[number],
) {
  const data = client.getQueryData<InfiniteData<ImportItemsPage>>(
    importKeys.items(filter),
  );
  if (data === undefined) throw new Error(`${filter} 목록 캐시가 없다`);
  return data.pages
    .flatMap((page) => page.items)
    .find((card) => card.itemId === OTHER_ID);
}

describe('useRetryItem', () => {
  beforeEach(() => api.retryItem.mockReset());

  it('받아들여지면 다시 받기 전에도 상세가 "정리 중"이 된다 — 그래야 끝날 때까지 확인이 이어진다', async () => {
    const client = await retryWithUsed(1);

    expect(
      client.getQueryData(collectionKeys.detail(PRESSED_ID)),
    ).toMatchObject({ retry: 'IN_PROGRESS' });
    expect(
      client.getQueryState(collectionKeys.detail(PRESSED_ID)),
    ).toMatchObject({ isInvalidated: true });
  });

  it('5번째가 받아들여지면 다른 정리 실패 카드의 [다시 정리하기]가 바로 꺼지고, 목록 · 다른 상세를 다시 받는다', async () => {
    const client = await retryWithUsed(5);

    for (const filter of FILTERS) {
      expect(otherCardIn(client, filter)).toMatchObject({ retryable: false });
      expect(client.getQueryState(importKeys.items(filter))).toMatchObject({
        isInvalidated: true,
      });
    }
    expect(client.getQueryState(collectionKeys.detail(OTHER_ID))).toMatchObject(
      { isInvalidated: true },
    );
  });

  it('남은 횟수가 있으면 다른 카드 · 상세는 그대로다', async () => {
    const client = await retryWithUsed(4);

    for (const filter of FILTERS)
      expect(otherCardIn(client, filter)).toMatchObject({ retryable: true });
    expect(client.getQueryState(collectionKeys.detail(OTHER_ID))).toMatchObject(
      { isInvalidated: false },
    );
  });
});

describe('itemQueries.limits', () => {
  const NOW = '2026-12-31T14:59:00Z';
  const MIDNIGHT = '2026-12-31T15:00:00Z';
  const MONDAY = '2027-01-03T15:00:00Z';

  beforeEach(() => {
    vi.useFakeTimers({ now: Date.parse(NOW) });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['다시 정리', { retry: MIDNIGHT, reclassify: MONDAY }],
    ['재분류', { retry: MONDAY, reclassify: MIDNIGHT }],
  ])(
    '저장 한도가 월요일에 채워져도 %s 한도가 채워지는 자정에 다시 받는다',
    async (_, { retry, reclassify }) => {
      const limitUntil = (resetAt: string) => ({ used: 1, limit: 5, resetAt });
      api.getImportLimits.mockReset().mockResolvedValue(
        getImportLimitsSchema.parse({
          save: limitUntil(MONDAY),
          retry: limitUntil(retry),
          reclassify: limitUntil(reclassify),
        }),
      );
      const queryClient = makeQueryClient();
      const { unmount } = renderHook(() => useQuery(itemQueries.limits()), {
        wrapper: ({ children }: { children: ReactNode }) => (
          <QueryClientProvider client={queryClient}>
            {children}
          </QueryClientProvider>
        ),
      });
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(api.getImportLimits).toHaveBeenCalledTimes(1);

      const untilMidnight = Date.parse(MIDNIGHT) - Date.now();
      await act(() => vi.advanceTimersByTimeAsync(untilMidnight));
      expect(api.getImportLimits).toHaveBeenCalledTimes(1);

      // 조회가 화면에 알리는 데 드는 몇 ms 만큼 여유를 둔다
      await act(() => vi.advanceTimersByTimeAsync(LIMIT_RESET_DELAY_MS + 100));
      expect(api.getImportLimits).toHaveBeenCalledTimes(2);
      unmount();
    },
  );
});
