// 잡으려는 실패: 가져오기를 떠난 뒤 끝난 카드가 현황과 목록에 다르게 남거나,
// 컬렉션에서 담은 링크가 정리가 끝나도 나타나지 않거나(#408), 확인할 카드가 없는데도 5초 확인을 계속하는 것.
import { Activity, type ReactNode } from 'react';

import { QueryClientProvider, focusManager } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import * as collectionApi from '@/features/collection/collection-api';
import { CollectionDashboardContent } from '@/features/collection/components/CollectionDashboardContent';
import { CollectionList } from '@/features/collection/components/CollectionList';
import { CollectionStatusWatcher } from '@/features/collection/components/CollectionStatusWatcher';
import { getImportStatusSchema } from '@/features/import/api/get-import-status.schema';
import { saveItemSchema } from '@/features/import/api/save-item.schema';
import { ImportStatusWatcher } from '@/features/import/components/ImportStatusWatcher';
import * as importApi from '@/features/import/import-api';
import {
  importMutationKeys,
  importQueries,
  useSaveItem,
} from '@/features/import/import-queries';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { getImportItemsSchema } from '@/lib/api/get-import-items.schema';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
import { getItemsSchema } from '@/lib/api/get-items.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { collectionKeys } from '@/lib/query/item-cache-keys';
import { collectionItemRoute, ROUTES } from '@/lib/routes';

let pathname: string;
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

const savedAt = '2026-12-12T03:00:00Z';
const me = myInfoSchema.parse({
  memberId: 1,
  nickname: '나현',
  loginProvider: 'KAKAO',
  email: null,
  joinedAt: savedAt,
  termsAgreementRequired: false,
  aiTransferAgreed: true,
});
const processing = {
  itemId: 5,
  title: '링크',
  platform: 'OTHER',
  platformName: 'example.com',
  originalUrl: 'https://example.com/a',
  requestedAt: savedAt,
  savedAt,
  chip: 'PROCESSING',
  reclassifying: false,
  inCollection: false,
  failReason: null,
  retryable: false,
  memoNeeded: false,
};
const completed = getImportStatusSchema.parse({
  items: [],
  completedItemIds: [5],
  counts: { all: 0, unclassified: 0 },
});
const allImports = importQueries.items('ALL').queryKey;

/** `cached` 가 거짓이면 가져오기 화면을 연 적이 없는 상태 — 목록은 서버에만 있다 */
function setup(ids: number[], { cached } = { cached: true }) {
  const client = makeQueryClient();
  client.setQueryData(memberQueries.me().queryKey, me);
  const page = getImportItemsSchema.parse({
    counts: { all: ids.length, unclassified: 0 },
    nextCursor: null,
    items: ids.map((itemId) => ({ ...processing, itemId })),
  });
  if (cached)
    client.setQueryData(allImports, { pages: [page], pageParams: [null] });
  // 실제 쿼리와 구독을 쓰고 요청의 시점 · 대상만 관찰한다.
  const list = vi.spyOn(importApi, 'getImportItems').mockResolvedValue(page);
  const check = vi
    .spyOn(importApi, 'getImportStatus')
    .mockResolvedValue(completed);
  const view = (children: ReactNode = null) => (
    <QueryClientProvider client={client}>
      <CollectionStatusWatcher />
      {children}
    </QueryClientProvider>
  );
  return { client, check, list, view };
}

function list(count: number) {
  return getItemsSchema.parse({
    count,
    nextCursor: null,
    items: Array.from({ length: count }, (_, index) => ({
      itemId: count - index,
      title: '링크 ' + (count - index),
      savedAt,
      cardType: 'B',
      thumbnailUrl: null,
      platform: 'OTHER',
      platformName: 'example.com',
      memo: null,
      confirmed: false,
      bookmarked: false,
    })),
  });
}

function summary(count: number) {
  return getItemSummarySchema.parse({
    total: { count },
    unconfirmed: { count, lastSavedAt: savedAt, thumbnailUrl: null },
    bookmarked: { count: 0 },
    recent: list(count).items.slice(0, 4),
  });
}

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
  pathname = ROUTES.collection;
});
afterEach(() => {
  focusManager.setFocused(undefined);
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('저장 직후에도 5초 뒤 현황 4개가 5개가 되고, 전체 목록과 돌아온 현황도 5개다', async () => {
  const { client, check, view } = setup([5]);
  await client
    .getMutationCache()
    .build(client, {
      mutationKey: importMutationKeys.save,
      mutationFn: async () => null,
    })
    .execute(undefined);
  client.setQueryData(collectionKeys.summary, summary(4));
  client.setQueryData(collectionKeys.list('ALL'), {
    pages: [list(4)],
    pageParams: [null],
  });
  vi.spyOn(collectionApi, 'getItemSummary').mockResolvedValue(summary(5));
  vi.spyOn(collectionApi, 'getItems').mockResolvedValue(list(5));

  // Next 가 탭을 옮길 때 이전 화면을 Activity 로 숨긴다. 가져오기의 1초 확인과 완료 토스트는 따라오지 않는다.
  const onCompleted = vi.fn();
  const tabs = (importing: boolean) =>
    view(
      <>
        <Activity mode={importing ? 'visible' : 'hidden'}>
          <ImportStatusWatcher source="import" onCompleted={onCompleted} />
        </Activity>
        {!importing && <CollectionDashboardContent />}
      </>,
    );
  check.mockResolvedValueOnce(
    getImportStatusSchema.parse({
      items: [processing],
      completedItemIds: [],
      counts: { all: 1, unclassified: 0 },
    }),
  );
  pathname = ROUTES.import;
  const { rerender } = render(tabs(true));
  await advance(1_010);
  expect(check).toHaveBeenCalledOnce();
  pathname = ROUTES.collection;
  rerender(tabs(false));
  await advance(4_999);
  expect(check).toHaveBeenCalledOnce();
  expect(screen.getByRole('link', { name: /전체.*4/ })).toBeVisible();
  await advance(10);
  expect(screen.getByRole('link', { name: /전체.*5/ })).toBeVisible();
  pathname = ROUTES.collectionAll;
  rerender(view(<CollectionList filter="ALL" />));
  await advance(10);
  expect(screen.getByRole('heading', { name: '전체 5개' })).toBeVisible();
  expect(screen.getAllByRole('listitem')).toHaveLength(5);
  pathname = ROUTES.collection;
  rerender(view(<CollectionDashboardContent />));
  await advance(30_000);
  expect(screen.getByRole('link', { name: /전체.*5/ })).toBeVisible();
  expect(check).toHaveBeenCalledTimes(2);
  expect(onCompleted).not.toHaveBeenCalled();
});

it('가져오기 화면을 연 적이 없어도 정리 중인 카드를 찾아 확인한다', async () => {
  const { view, check } = setup([5], { cached: false });
  render(view());
  await advance(5_100);
  expect(check.mock.calls.map(([ids]) => ids)).toEqual([[5]]);
});

it('컬렉션에서 담은 링크도 정리가 끝나면 현황에 들어간다', async () => {
  const { client, view } = setup([], { cached: false });
  client.setQueryData(collectionKeys.summary, summary(4));
  // 담자마자 한 번 다시 받는다 — 아직 정리 중이라 개수는 그대로다
  vi.spyOn(collectionApi, 'getItemSummary')
    .mockResolvedValueOnce(summary(4))
    .mockResolvedValue(summary(5));
  vi.spyOn(importApi, 'saveItem').mockResolvedValue(
    saveItemSchema.parse({
      alreadySaved: false,
      item: { ...processing, chip: 'PENDING' },
      saveLimit: { used: 1, limit: 20, resetAt: savedAt },
    }),
  );
  function SaveButton() {
    const saveItem = useSaveItem();
    const link = { url: processing.originalUrl, memo: '' };
    return <button onClick={() => saveItem.mutate(link)}>담기</button>;
  }
  render(
    view(
      <>
        <SaveButton />
        <CollectionDashboardContent />
      </>,
    ),
  );
  await advance(10);
  fireEvent.click(screen.getByRole('button', { name: '담기' }));
  await advance(10);
  expect(screen.getByRole('link', { name: /전체.*4/ })).toBeVisible();
  await advance(5_100);
  expect(screen.getByRole('link', { name: /전체.*5/ })).toBeVisible();
});

it('떠나 있는 동안 정리가 끝난 링크도 돌아오면 현황에 들어간다', async () => {
  const { client, list, view } = setup([5]);
  client.setQueryData(collectionKeys.summary, summary(4));
  vi.spyOn(collectionApi, 'getItemSummary').mockResolvedValue(summary(5));
  const tabs = () =>
    view(
      <Activity mode={pathname === ROUTES.collection ? 'visible' : 'hidden'}>
        <CollectionDashboardContent />
      </Activity>,
    );
  const { rerender } = render(tabs());
  pathname = ROUTES.chat;
  rerender(tabs());
  // 끝난 카드는 서버 목록에서 빠진다 — 새로 받은 목록만 보면 끝난 줄 모른다
  list.mockResolvedValue({
    counts: { all: 0, unclassified: 0 },
    items: [],
    nextCursor: null,
  });
  await advance(10_000);
  pathname = ROUTES.collection;
  rerender(tabs());
  await advance(5_100);
  expect(screen.getByRole('link', { name: /전체.*5/ })).toBeVisible();
});

it('정리 중인 카드가 없으면 상태를 확인하지 않는다', async () => {
  const { view, check } = setup([], { cached: false });
  render(view());
  await advance(30_000);
  expect(check).not.toHaveBeenCalled();
});

it('목록을 옮겨도 확인 간격을 유지하고, 완료된 카드와 지워진 카드를 빼고 계속 확인한다', async () => {
  const { view, check, client } = setup([5, 6, 7]);
  check
    .mockResolvedValueOnce(
      getImportStatusSchema.parse({
        completedItemIds: [5],
        items: [{ ...processing, itemId: 6 }],
        counts: { all: 1, unclassified: 0 },
      }),
    )
    .mockResolvedValueOnce(
      getImportStatusSchema.parse({
        completedItemIds: [],
        items: [
          {
            ...processing,
            itemId: 6,
            chip: 'FAILED',
            failReason: 'ACCESS_DENIED',
          },
        ],
        counts: { all: 1, unclassified: 0 },
      }),
    );
  const { rerender } = render(view());
  await advance(3000);
  pathname = ROUTES.collectionAll;
  rerender(view());
  await advance(2100);
  expect(check).toHaveBeenCalledOnce();
  pathname = ROUTES.collectionUnconfirmed;
  rerender(view());
  await advance(15000);
  expect(check.mock.calls.map(([ids]) => ids)).toEqual([[5, 6, 7], [6]]);
  expect(client.getQueryData(allImports)).toMatchObject({
    pages: [{ items: [{ itemId: 6, chip: 'FAILED' }] }],
  });
});

it.each([ROUTES.collectionBookmarked, collectionItemRoute(5), ROUTES.chat])(
  '%s 에서는 확인하지 않는다',
  async (path) => {
    pathname = path;
    const { view, check } = setup([5]);
    render(view());
    await advance(15000);
    expect(check).not.toHaveBeenCalled();
  },
);

it('동의 철회 중과 화면이 숨겨진 동안에는 확인하지 않는다', async () => {
  const { view, check, client } = setup([5]);
  const key = memberQueries.me().queryKey;
  client.setQueryData(key, { ...me, aiTransferAgreed: false });
  render(view());
  await advance(10000);
  expect(check).not.toHaveBeenCalled();
  focusManager.setFocused(false);
  act(() => {
    client.setQueryData(key, me);
  });
  await advance(10000);
  expect(check).not.toHaveBeenCalled();
  act(() => focusManager.setFocused(true));
  await advance(5100);
  expect(check).toHaveBeenCalledOnce();
});

it('상태 조회가 실패하면 5초 뒤에 다시 확인하고 컬렉션을 떠나면 요청을 취소한다', async () => {
  const { view, check } = setup([5]);
  check
    .mockRejectedValueOnce(new Error('연결 끊김'))
    .mockImplementationOnce(() => new Promise(() => {}));
  const { unmount } = render(view());
  await advance(9_999);
  expect(check).toHaveBeenCalledOnce();
  await advance(5_001);
  expect(check).toHaveBeenCalledTimes(2);
  const signal = check.mock.calls[1][1];
  expect(signal.aborted).toBe(false);
  unmount();
  expect(signal.aborted).toBe(true);
  await advance(10_000);
  expect(check).toHaveBeenCalledTimes(2);
});
