// 잡으려는 실패: 같은 저장물에 같은 변경(메모 저장 · 카테고리 고르기 · 조회 기록)을 연타하면 서버로 두 번 간다 — 조회 기록이면 두 번 센다.
// 연타 시험은 fetch 에서 받은 요청을 세고 409 로 끝낸다. 변경 성공 뒤 가져오기 목록이 기존 캐시를 계속 쓰는 것도 확인한다.
// 잡으려는 실패: 카테고리를 바꾸고 대시보드로 돌아가면 진열대가 옛 개수로 보였다가 바뀐다(#446).
// 잡으려는 실패: 이미지 상세를 보고 돌아가도 목록에 미확인 점과 개수가 남거나, 링크까지 확인으로 바꾸거나, 다시 받던 상세가 끊긴 채 남는다(#454).
// 잡으려는 실패: 다른 탭에서 저장물을 지우고 돌아와도 현황 · 목록을 다시 받지 않아 지운 카드와 개수가 남는다(#299).
import type { ReactNode } from 'react';

import {
  focusManager,
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  collectionQueries,
  useChooseItemCategory,
  useDeleteItem,
  useRecordItemView,
  useUpdateItemMemo,
} from '@/features/collection/collection-queries';
import { setAccessToken } from '@/lib/api/access-token';
import { getImportItemsSchema } from '@/lib/api/get-import-items.schema';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { getItemsSchema } from '@/lib/api/get-items.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { importKeys } from '@/lib/query/item-cache-keys';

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

/** 훅마다 변수 타입이 달라, 표에서는 "같은 값을 두 번 넘기는지"만 보게 넓힌다 (메서드 모양이라 변수 타입을 따지지 않는다) */
interface MutationProbe {
  mutate(variables: unknown): void;
  isPending: boolean;
}

interface Case {
  name: string;
  useHook: (itemId: number) => MutationProbe;
  variables: unknown;
}

const cases: Case[] = [
  { name: '메모 저장', useHook: useUpdateItemMemo, variables: '메모' },
  {
    name: '카테고리 고르기',
    useHook: useChooseItemCategory,
    variables: 'PLACE',
  },
  {
    name: '조회 기록',
    useHook: useRecordItemView,
    variables: { entryPath: 'COLLECTION', messageId: null },
  },
];

describe('컬렉션 변경 요청', () => {
  it.each(cases)(
    '$name — 진행 중에 같은 요청을 연타해도 한 번만 보내고, 끝난 뒤에는 다시 보낸다',
    async ({ useHook, variables }) => {
      const { result } = renderWithClient(() => useHook(1));
      const mutate = (value: unknown) => result.current.mutate(value);

      act(() => {
        mutate(variables);
        mutate(variables);
      });
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

      act(() => answerAll());
      await waitFor(() => expect(result.current.isPending).toBe(false));

      act(() => mutate(variables));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    },
  );

  it('다른 저장물이면 같은 값이어도 각각 보낸다', async () => {
    const first = renderWithClient(() => useUpdateItemMemo(1));
    const second = renderWithClient(() => useUpdateItemMemo(2));

    act(() => {
      first.result.current.mutate('메모');
      second.result.current.mutate('메모');
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});

describe('컬렉션 변경을 가져오기에 반영', () => {
  it.each([
    {
      name: '메모 저장',
      useHook: useUpdateItemMemo,
      variables: '메모',
      response: () => Response.json({ data: { memo: '메모' } }),
    },
    {
      name: '카테고리 고르기',
      useHook: useChooseItemCategory,
      variables: 'PLACE',
      response: () =>
        Response.json({
          data: { category: { code: 'PLACE', name: '맛집·장소' } },
        }),
    },
    {
      name: '삭제',
      useHook: useDeleteItem,
      variables: undefined,
      response: () => new Response(null, { status: 204 }),
    },
  ] satisfies (Case & { response: () => Response })[])(
    '$name 성공 뒤 가져오기 전체와 미분류 목록을 무효화한다',
    async ({ useHook, variables, response }) => {
      const client = makeQueryClient();
      const listKeys = [
        importKeys.items('ALL'),
        importKeys.items('UNCLASSIFIED'),
      ];
      const page = getImportItemsSchema.parse({
        counts: { all: 0, unclassified: 0 },
        items: [],
        nextCursor: null,
      });
      for (const key of listKeys)
        client.setQueryData(key, { pages: [page], pageParams: [null] });
      const limitsKey = importKeys.limits;
      const limit = { used: 0, limit: 5, resetAt: '2026-12-12T15:00:00Z' };
      client.setQueryData(
        limitsKey,
        getImportLimitsSchema.parse({
          save: { ...limit, limit: 20 },
          retry: limit,
          reclassify: limit,
        }),
      );
      fetchMock.mockResolvedValueOnce(response());
      const { result } = renderWithClient(
        (): MutationProbe => useHook(1),
        client,
      );

      act(() => result.current.mutate(variables));
      await waitFor(() => {
        for (const key of listKeys)
          expect(client.getQueryState(key)).toMatchObject({
            isInvalidated: true,
          });
      });
      expect(client.getQueryState(limitsKey)).toMatchObject({
        isInvalidated: false,
      });
    },
  );
});

describe('카테고리 고르기를 진열대에 반영', () => {
  it('앞 카테고리에서 하나 빼고 새 카테고리에 하나 더한다', async () => {
    const client = makeQueryClient();
    const { queryKey } = collectionQueries.summary();
    client.setQueryData(
      queryKey,
      getItemSummarySchema.parse({
        unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
        total: { count: 4 },
        bookmarked: { count: 0 },
        recent: [],
        categories: [
          { code: 'PLACE', name: '맛집·장소', count: 1, thumbnailUrl: null },
          { code: 'ETC', name: '기타', count: 3, thumbnailUrl: null },
        ],
        attentionCount: 0,
        inProgressCount: 0,
      }),
    );
    client.setQueryData(
      collectionQueries.detail(1).queryKey,
      getItemSchema.parse({
        itemId: 1,
        title: '저장한 글',
        thumbnailUrl: null,
        platform: 'BLOG',
        platformName: '블로그',
        savedAt: '2026-12-12T03:00:00Z',
        originalUrl: 'https://example.com/post',
        confirmed: true,
        bookmarked: false,
        memo: null,
        category: { code: 'ETC', name: '기타' },
        processStatus: 'DONE',
        failReason: null,
        retry: 'HIDDEN',
        linkOnly: false,
        reclassify: 'HIDDEN',
        reclassifyResult: null,
      }),
    );
    fetchMock.mockResolvedValueOnce(
      Response.json({
        data: { category: { code: 'PLACE', name: '맛집·장소' } },
      }),
    );
    const { result } = renderWithClient(() => useChooseItemCategory(1), client);

    act(() => result.current.mutate('PLACE'));

    await waitFor(() =>
      expect(client.getQueryData(queryKey)).toMatchObject({
        categories: [
          { code: 'PLACE', count: 2 },
          { code: 'ETC', count: 2 },
        ],
      }),
    );
  });
});

describe('조회 기록을 목록에 반영', () => {
  const list = collectionQueries.list('ALL');
  const detail = collectionQueries.detail(1);

  function openedDetail(itemType: 'IMAGE' | 'LINK') {
    const client = makeQueryClient();
    const card = {
      itemId: 1,
      title: '저장한 정보',
      thumbnailUrl: null,
      platform: 'OTHER',
      platformName: null,
      savedAt: '2026-12-12T03:00:00Z',
      confirmed: false,
      bookmarked: false,
      memo: null,
      itemType,
      originalUrl: 'https://example.com/1.jpg',
      category: { code: 'ETC', name: '기타' },
      processStatus: 'DONE',
    };
    client.setQueryData(list.queryKey, {
      pages: [
        getItemsSchema.parse({
          count: 1,
          counts: { link: 0, image: 1, unconfirmed: 1 },
          items: [{ ...card, cardType: 'A' }],
          nextCursor: null,
        }),
      ],
      pageParams: [null],
    });
    client.setQueryData(
      detail.queryKey,
      getItemSchema.parse({
        ...card,
        failReason: null,
        retry: 'HIDDEN',
        linkOnly: false,
        reclassify: 'HIDDEN',
        reclassifyResult: null,
      }),
    );
    const detailRequests: string[] = [];
    fetchMock.mockImplementation((input) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.endsWith('/view'))
        return Promise.resolve(new Response(null, { status: 204 }));
      detailRequests.push(url);
      return new Promise(() => {});
    });
    const { result } = renderWithClient(() => {
      useQuery(detail);
      return useRecordItemView(1);
    }, client);
    return { client, detailRequests, result };
  }

  it.each([
    { itemType: 'IMAGE', confirmed: true, unconfirmed: 0 },
    { itemType: 'LINK', confirmed: false, unconfirmed: 1 },
  ] as const)(
    '$itemType 상세를 열면 목록의 확인 여부는 $confirmed, 미확인은 $unconfirmed 개다',
    async ({ itemType, confirmed, unconfirmed }) => {
      const { client, detailRequests, result } = openedDetail(itemType);

      act(() =>
        result.current.mutate({ entryPath: 'COLLECTION', messageId: null }),
      );
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(client.getQueryData(list.queryKey)).toMatchObject({
        pages: [{ counts: { unconfirmed }, items: [{ confirmed }] }],
      });
      expect(detailRequests).toHaveLength(0);
    },
  );

  it('상세를 다시 받던 중이었으면 끊지 않고 이어서 받는다', async () => {
    const { client, detailRequests, result } = openedDetail('IMAGE');
    act(() => void client.invalidateQueries({ queryKey: detail.queryKey }));
    await waitFor(() => expect(detailRequests).toHaveLength(1));

    act(() =>
      result.current.mutate({ entryPath: 'COLLECTION', messageId: null }),
    );

    await waitFor(() => expect(detailRequests).toHaveLength(2));
  });
});

describe('탭으로 돌아오기', () => {
  // 받은 지 60초가 안 된(신선한) 캐시를 심는다 — 기본값이면 돌아와도 다시 받지 않는 상태
  function seededClient() {
    const queryClient = makeQueryClient();
    queryClient.setQueryData(
      collectionQueries.summary().queryKey,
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
    queryClient.setQueryData(collectionQueries.list('ALL').queryKey, {
      pages: [
        getItemsSchema.parse({
          count: 0,
          counts: null,
          items: [],
          nextCursor: null,
        }),
      ],
      pageParams: [null],
    });
    return queryClient;
  }

  afterEach(() => {
    focusManager.setFocused(undefined);
  });

  // 훅마다 결과 타입이 달라 표에서는 결과를 쓰지 않는다 — 다시 받았는지는 fetch 로 본다
  it.each<{ name: string; useHook: () => unknown }>([
    {
      name: '현황',
      useHook: () => useQuery(collectionQueries.summary()),
    },
    {
      name: '전체 목록',
      useHook: () => useInfiniteQuery(collectionQueries.list('ALL')),
    },
  ])(
    '$name — 받은 지 얼마 안 됐어도 탭으로 돌아오면 다시 받는다',
    async ({ useHook }) => {
      renderWithClient(useHook, seededClient());
      expect(fetchMock).not.toHaveBeenCalled();

      act(() => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
      });

      await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    },
  );
});
