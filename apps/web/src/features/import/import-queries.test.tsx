// 잡으려는 실패: 버튼을 연타하면 같은 변경 요청(링크 저장 · 다시 정리하기)이 서버로 두 번 간다 — 같은 링크가 두 번 저장되거나 한도가 두 번 깎인다.
// 연타 시험은 fetch 에서 받은 요청을 세고 409 로 끝낸다.
// 가져오기 탭에 다시 들어와도 전에 받은 목록을 그대로 써 정리 상태 칩이 옛 값으로 남는 것도 본다(#348).
// 정리 완료 뒤 컬렉션이, 새 링크 저장 뒤 채팅이 기존 캐시를 계속 쓰는 것도 확인한다.
// 목록을 받는 중에 저장하면 저장 전 응답이 새 카드를 덮어 상태 확인이 시작되지 않는 것도 본다(#408).
// 고를 때 올리지 못한 이미지를 다시 올리지 않아 [담기]가 계속 실패하는 것, 이미 담은 이미지를 새로 담았다고 알리는 것도 본다(#438).
import type { ReactNode } from 'react';

import {
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  importQueries,
  useApplyImportStatus,
  useSaveItem,
  useSavePickedImage,
} from '@/features/import/import-queries';
import { countsOf, STATUS_POLL_INTERVAL_MS } from '@/features/import/utils';
import { setAccessToken } from '@/lib/api/access-token';
import { getCurrentChatSchema } from '@/lib/api/get-current-chat.schema';
import { getImportItemsSchema } from '@/lib/api/get-import-items.schema';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
import { getItemsSchema } from '@/lib/api/get-items.schema';
import { importCardSchema } from '@/lib/api/import-card.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { chatKeys, collectionKeys } from '@/lib/query/item-cache-keys';
import { useRetryItem } from '@/lib/query/item-queries';

const fetchMock = vi.fn<typeof fetch>();
let answerAll: () => void = () => {};

/** 응답을 붙잡아 두었다가 `answerAll()` 로 한꺼번에 실패시킨다 — 그 사이가 "진행 중" */
function holdResponses() {
  const waiting: Array<(response: Response) => void> = [];
  fetchMock.mockImplementation(
    () => new Promise((resolve) => waiting.push(resolve)),
  );
  answerAll = () => {
    for (const resolve of waiting.splice(0))
      resolve(new Response(null, { status: 409 }));
  };
}

function renderWithClient<T>(
  useHook: () => T,
  queryClient = new QueryClient(),
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(useHook, { wrapper });
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  // 로그인해 토큰이 있는 상태 — 토큰이 없으면 요청 전에 재발급부터 한다(client-auth.test.ts)
  setAccessToken('test-token');
  holdResponses();
});

afterEach(() => {
  answerAll();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

const LINK = { url: 'https://example.com/a', memo: '' };

const pendingCard = importCardSchema.parse({
  itemId: 1,
  originalUrl: LINK.url,
  title: null,
  platform: 'OTHER',
  platformName: 'example.com',
  chip: 'PENDING',
  failReason: null,
  retryable: false,
  requestedAt: '2026-12-12T03:00:00Z',
  savedAt: '2026-12-12T03:00:00Z',
  memoNeeded: false,
  reclassifying: false,
  inCollection: false,
});

/** 훅마다 변수 타입이 달라, 표에서는 "같은 값을 두 번 넘기는지"만 보게 넓힌다 (메서드 모양이라 변수 타입을 따지지 않는다) */
interface MutationProbe {
  mutate(variables: unknown): void;
  isPending: boolean;
}

interface Case {
  name: string;
  useHook: () => MutationProbe;
  variables: unknown;
}

const cases: Case[] = [
  { name: '링크 저장', useHook: useSaveItem, variables: LINK },
  { name: '다시 정리하기', useHook: useRetryItem, variables: 5 },
];

describe('가져오기 변경 요청', () => {
  it.each(cases)(
    '$name — 진행 중에 같은 요청을 연타해도 한 번만 보내고, 끝난 뒤에는 다시 보낸다',
    async ({ useHook, variables }) => {
      const { result } = renderWithClient(useHook);
      const mutate = (value: unknown) => result.current.mutate(value);

      act(() => {
        mutate(variables);
        // 같은 내용의 새 객체여도 같은 요청이다
        mutate(structuredClone(variables));
      });
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

      act(() => answerAll());
      await waitFor(() => expect(result.current.isPending).toBe(false));

      act(() => mutate(variables));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    },
  );

  it('링크 저장 — 다른 링크를 이어 저장하면 각각 보낸다', async () => {
    const { result } = renderWithClient(() => useSaveItem());

    act(() => {
      result.current.mutate(LINK);
      result.current.mutate({ ...LINK, url: 'https://example.com/b' });
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});

describe('가져오기 탭에 다시 들어올 때', () => {
  it('목록을 받은 지 상태 확인 간격이 지났으면 다시 받는다', async () => {
    const client = makeQueryClient();
    const page = getImportItemsSchema.parse({
      counts: { all: 1, unclassified: 0 },
      items: [{ ...pendingCard, chip: 'PROCESSING' }],
      nextCursor: null,
    });
    client.setQueryData(
      importQueries.items('ALL').queryKey,
      { pages: [page], pageParams: [null] },
      { updatedAt: Date.now() - STATUS_POLL_INTERVAL_MS },
    );

    renderWithClient(
      () => useInfiniteQuery(importQueries.items('ALL')),
      client,
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });
});

describe('목록을 받는 중에 저장할 때', () => {
  it('처음 받던 목록을 취소하고 다시 받아 새 카드를 놓치지 않는다', async () => {
    const { result } = renderWithClient(() => {
      useInfiniteQuery(importQueries.items('ALL'));
      return useSaveItem();
    }, makeQueryClient());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [listRequest] = fetchMock.mock.calls;

    fetchMock.mockResolvedValueOnce(
      Response.json({
        data: {
          alreadySaved: false,
          item: pendingCard,
          saveLimit: { used: 1, limit: 20, resetAt: pendingCard.savedAt },
        },
      }),
    );
    act(() => result.current.mutate(LINK));

    // 저장 요청 다음에 같은 목록을 한 번 더 받는다
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(fetchMock.mock.calls[2][0]).toBe(listRequest[0]);
  });

  it('다시 받던 목록의 응답이 저장보다 늦게 와도 새 카드가 남는다', async () => {
    const client = makeQueryClient();
    const { queryKey } = importQueries.items('ALL');
    const pageOf = (items: unknown[]) =>
      getImportItemsSchema.parse({
        counts: { all: items.length, unclassified: 0 },
        items,
        nextCursor: null,
      });
    client.setQueryData(
      queryKey,
      { pages: [pageOf([])], pageParams: [null] },
      { updatedAt: Date.now() - STATUS_POLL_INTERVAL_MS },
    );
    let answerOldList: (response: Response) => void = () => {};
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        answerOldList = resolve;
      }),
    );
    const { result } = renderWithClient(() => {
      useInfiniteQuery(importQueries.items('ALL'));
      return useSaveItem();
    }, client);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    fetchMock
      .mockResolvedValueOnce(
        Response.json({
          data: {
            alreadySaved: false,
            item: pendingCard,
            saveLimit: { used: 1, limit: 20, resetAt: pendingCard.savedAt },
          },
        }),
      )
      .mockResolvedValueOnce(Response.json({ data: pageOf([pendingCard]) }));
    await act(() => result.current.mutateAsync(LINK));
    act(() => answerOldList(Response.json({ data: pageOf([]) })));
    await waitFor(() => expect(client.isFetching()).toBe(0));

    expect(client.getQueryData(queryKey)).toMatchObject({
      pages: [{ items: [{ itemId: pendingCard.itemId }] }],
    });
  });
});

describe('가져오기 결과를 다른 탭에 반영', () => {
  it.each([
    { name: '분류 완료', items: [], completedItemIds: [pendingCard.itemId] },
    {
      name: '미분류로 정리 완료',
      items: [{ ...pendingCard, chip: null }],
      completedItemIds: [],
    },
  ])(
    '$name 응답 뒤 컬렉션 목록과 현황을 무효화한다',
    async ({ items, completedItemIds }) => {
      const client = makeQueryClient();
      const summaryKey = collectionKeys.summary;
      const listKeys = [
        collectionKeys.list('ALL'),
        collectionKeys.list('BOOKMARKED'),
      ];
      const emptyList = getItemsSchema.parse({
        count: 0,
        counts: null,
        items: [],
        nextCursor: null,
      });
      for (const key of listKeys)
        client.setQueryData(key, { pages: [emptyList], pageParams: [null] });
      client.setQueryData(
        summaryKey,
        getItemSummarySchema.parse({
          unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
          total: { count: 0 },
          bookmarked: { count: 0 },
          recent: [],
          categories: [],
          attentionCount: 0,
          inProgressCount: 0,
        }),
      );
      client.setQueryData(importQueries.items('ALL').queryKey, {
        pages: [
          getImportItemsSchema.parse({
            counts: null,
            items: [pendingCard],
            nextCursor: null,
          }),
        ],
        pageParams: [null],
      });
      renderWithClient(() => useApplyImportStatus(vi.fn()), client);
      fetchMock.mockResolvedValueOnce(
        Response.json({ data: { counts: null, items, completedItemIds } }),
      );

      await act(() =>
        client.fetchQuery({
          ...importQueries.status([pendingCard.itemId], null),
          staleTime: 0,
        }),
      );

      for (const key of [summaryKey, ...listKeys])
        expect(client.getQueryState(key)).toMatchObject({
          isInvalidated: true,
        });
    },
  );

  it('새 링크 저장 뒤 캐시에 있던 채팅의 저장물 0개 상태를 갱신하고 대화 조회를 무효화한다', async () => {
    const client = makeQueryClient();
    const queryKey = chatKeys.current;
    const dailyLimit = { used: 0, limit: 30, resetAt: '2026-12-12T15:00:00Z' };
    client.setQueryData(queryKey, {
      pages: [
        getCurrentChatSchema.parse({
          chatId: null,
          hasSavedItems: false,
          hasProcessingItems: false,
          dailyLimit,
          messages: [],
          hasMore: false,
        }),
      ],
      pageParams: [null],
    });
    fetchMock.mockResolvedValueOnce(
      Response.json(
        {
          data: {
            alreadySaved: false,
            item: pendingCard,
            saveLimit: { ...dailyLimit, used: 1, limit: 20 },
          },
        },
        { status: 201 },
      ),
    );
    const { result } = renderWithClient(useSaveItem, client);

    await act(() => result.current.mutateAsync(LINK));

    expect(client.getQueryState(queryKey)).toMatchObject({
      isInvalidated: true,
      data: { pages: [{ hasSavedItems: true }] },
    });
  });

  describe('저장 직후 탭 개수', () => {
    const saveLimit = { used: 1, limit: 20, resetAt: '2026-12-12T15:00:00Z' };

    function seedLists(client: ReturnType<typeof makeQueryClient>) {
      for (const filter of ['ALL', 'UNCLASSIFIED'] as const)
        client.setQueryData(importQueries.items(filter).queryKey, {
          pages: [
            getImportItemsSchema.parse({
              counts: { all: 0, unclassified: 0 },
              items: [],
              nextCursor: null,
            }),
          ],
          pageParams: [null],
        });
    }

    function countsIn(
      client: ReturnType<typeof makeQueryClient>,
      filter: 'ALL' | 'UNCLASSIFIED',
    ) {
      const data = client.getQueryData(importQueries.items(filter).queryKey);
      if (data === undefined) throw new Error(`${filter} 목록 캐시가 없다`);
      return countsOf(data.pages);
    }

    it('새 카드가 붙으면 상태 확인 전에도 두 목록의 전체 개수가 하나 늘고 미분류는 그대로다', async () => {
      const client = makeQueryClient();
      seedLists(client);
      fetchMock.mockResolvedValueOnce(
        Response.json(
          { data: { alreadySaved: false, item: pendingCard, saveLimit } },
          { status: 201 },
        ),
      );
      const { result } = renderWithClient(useSaveItem, client);

      await act(() => result.current.mutateAsync(LINK));

      expect(countsIn(client, 'ALL')).toEqual({ all: 1, unclassified: 0 });
      expect(countsIn(client, 'UNCLASSIFIED')).toEqual({
        all: 1,
        unclassified: 0,
      });
    });

    it('이미 저장한 링크면 새 카드가 없어 개수가 그대로다', async () => {
      const client = makeQueryClient();
      seedLists(client);
      fetchMock.mockResolvedValueOnce(
        Response.json({
          data: { alreadySaved: true, item: pendingCard, saveLimit },
        }),
      );
      const { result } = renderWithClient(useSaveItem, client);

      await act(() => result.current.mutateAsync(LINK));

      expect(countsIn(client, 'ALL')).toEqual({ all: 0, unclassified: 0 });
    });
  });
});

describe('고른 이미지 담기', () => {
  const prepared = { image: new Blob(['a']), originalHash: 'hash' };
  const imageCard = {
    itemId: 7,
    cardType: 'A',
    title: null,
    thumbnailUrl: null,
    platform: 'OTHER',
    platformName: null,
    savedAt: '2026-12-24T03:00:00Z',
    memo: '메모',
    confirmed: false,
    bookmarked: false,
  };
  const imageLimit = {
    used: 1,
    limit: 20,
    resetAt: '2026-12-28T00:00:00+09:00',
  };
  const respond = (data: unknown) => new Response(JSON.stringify({ data }));

  it('고를 때 올리지 못했으면 다시 올린 뒤 담는다', async () => {
    fetchMock
      .mockResolvedValueOnce(respond({ alreadySaved: false, imageId: 'img' }))
      .mockResolvedValueOnce(
        respond({
          alreadySaved: false,
          item: imageCard,
          imageLimit,
        }),
      );
    const { result } = renderWithClient(() => useSavePickedImage());
    let saved: unknown;
    await act(async () => {
      saved = await result.current.mutateAsync({
        prepared,
        uploading: null,
        memo: '메모',
      });
    });
    expect(saved).toEqual({ kind: 'saved', imageLimit });
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      expect.stringContaining('/import/images'),
      expect.stringContaining('/items/images'),
    ]);
    const saveInit = fetchMock.mock.calls[1][1];
    expect(saveInit).toMatchObject({
      body: JSON.stringify({ imageId: 'img', memo: '메모' }),
    });
  });

  it('기다리던 올리기가 실패하면 다시 올리지 않고 바로 알린다', async () => {
    const { result } = renderWithClient(() => useSavePickedImage());
    await act(async () => {
      await expect(
        result.current.mutateAsync({
          prepared,
          uploading: Promise.reject(new Error('시간 초과')),
          memo: '',
        }),
      ).rejects.toThrow('시간 초과');
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('올린 이미지가 만료됐으면 다시 올려 새 값으로 담는다', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ code: 'ITEM_IMAGE_NOT_FOUND', message: '만료' }),
          { status: 400 },
        ),
      )
      .mockResolvedValueOnce(respond({ alreadySaved: false, imageId: 'new' }))
      .mockResolvedValueOnce(
        respond({ alreadySaved: false, item: imageCard, imageLimit }),
      );
    const { result } = renderWithClient(() => useSavePickedImage());
    let saved: unknown;
    await act(async () => {
      saved = await result.current.mutateAsync({
        prepared,
        uploading: Promise.resolve({ alreadySaved: false, imageId: 'old' }),
        memo: '메모',
      });
    });
    expect(saved).toEqual({ kind: 'saved', imageLimit });
    expect(fetchMock.mock.calls[2][1]).toMatchObject({
      body: JSON.stringify({ imageId: 'new', memo: '메모' }),
    });
  });

  it('이미 담은 이미지면 담지 않고 기존 저장물을 알려 준다', async () => {
    const { result } = renderWithClient(() => useSavePickedImage());
    let saved: unknown;
    await act(async () => {
      saved = await result.current.mutateAsync({
        prepared,
        uploading: Promise.resolve({ alreadySaved: true, savedItemId: 7 }),
        memo: '',
      });
    });
    expect(saved).toEqual({ kind: 'duplicate', itemId: 7 });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
