// 잡으려는 실패: 버튼을 연타하면 같은 변경 요청(링크 저장 · 다시 정리하기)이 서버로 두 번 간다 — 같은 링크가 두 번 저장되거나 한도가 두 번 깎인다.
// 연타 시험은 fetch 에서 받은 요청을 세고 409 로 끝낸다.
// 정리 완료 뒤 컬렉션이, 새 링크 저장 뒤 채팅이 기존 캐시를 계속 쓰는 것도 확인한다.
import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getCurrentChatSchema } from '@/features/chat/api/get-current-chat.schema';
import { chatQueries } from '@/features/chat/chat-queries';
import { getItemSummarySchema } from '@/features/collection/api/get-item-summary.schema';
import { getItemsSchema } from '@/features/collection/api/get-items.schema';
import { collectionQueries } from '@/features/collection/collection-queries';
import { getImportItemsSchema } from '@/features/import/api/get-import-items.schema';
import { importCardSchema } from '@/features/import/api/import-card.schema';
import {
  importQueries,
  useApplyImportStatus,
  useRetryItem,
  useSaveItem,
} from '@/features/import/import-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';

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
      const summaryKey = collectionQueries.summary().queryKey;
      const listKeys = [
        collectionQueries.list('ALL').queryKey,
        collectionQueries.list('UNCONFIRMED').queryKey,
        collectionQueries.list('BOOKMARKED').queryKey,
      ];
      const emptyList = getItemsSchema.parse({
        count: 0,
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
    const { queryKey } = chatQueries.current();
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
});
