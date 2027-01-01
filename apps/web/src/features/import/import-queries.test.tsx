// 잡으려는 실패: 버튼을 연타하면 같은 변경 요청(링크 저장 · 다시 정리하기)이 서버로 두 번 간다 — 같은 링크가 두 번 저장되거나 한도가 두 번 깎인다.
// 연타 시험은 fetch 에서 받은 요청을 세고 409 로 끝낸다.
// 새 링크 저장 뒤 컬렉션 현황 · 채팅이 기존 캐시를 계속 써, 정리 중인 개수가 늘지 않고 정리 결과 확인이 시작되지 않는 것도 본다.
// 고를 때 올리지 못한 이미지를 다시 올리지 않아 [담기]가 계속 실패하는 것, 이미 담은 이미지를 새로 담았다고 알리는 것도 본다(#438).
import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useSaveItem,
  useSavePickedImage,
} from '@/features/import/import-queries';
import { setAccessToken } from '@/lib/api/access-token';
import { getCurrentChatSchema } from '@/lib/api/get-current-chat.schema';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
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

describe('담은 결과를 다른 화면에 반영', () => {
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

  it.each([
    { name: '새로 담으면 다시 받게 한다', alreadySaved: false },
    { name: '이미 담은 링크면 그대로 둔다', alreadySaved: true },
  ])('컬렉션 현황을 $name', async ({ alreadySaved }) => {
    const client = makeQueryClient();
    client.setQueryData(
      collectionKeys.summary,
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
    const saveLimit = { used: 1, limit: 20, resetAt: pendingCard.savedAt };
    fetchMock.mockResolvedValueOnce(
      Response.json({ data: { alreadySaved, item: pendingCard, saveLimit } }),
    );
    const { result } = renderWithClient(useSaveItem, client);

    await act(() => result.current.mutateAsync(LINK));

    expect(client.getQueryState(collectionKeys.summary)).toMatchObject({
      isInvalidated: !alreadySaved,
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
