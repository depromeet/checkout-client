// 잡으려는 실패: 같은 저장물에 같은 변경(메모 저장 · 카테고리 고르기 · 조회 기록)을 연타하면 서버로 두 번 간다 — 조회 기록이면 두 번 센다.
// 연타 시험은 fetch 에서 받은 요청을 세고 409 로 끝낸다. 변경 성공 뒤 가져오기 목록이 기존 캐시를 계속 쓰는 것도 확인한다.
import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useChooseItemCategory,
  useDeleteItem,
  useRecordItemView,
  useUpdateItemMemo,
} from '@/features/collection/collection-queries';
import { getImportItemsSchema } from '@/features/import/api/get-import-items.schema';
import { getImportLimitsSchema } from '@/features/import/api/get-import-limits.schema';
import { importQueries } from '@/features/import/import-queries';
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
  { name: '조회 기록', useHook: useRecordItemView, variables: 'COLLECTION' },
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
        importQueries.items('ALL').queryKey,
        importQueries.items('UNCLASSIFIED').queryKey,
      ];
      const page = getImportItemsSchema.parse({
        counts: { all: 0, unclassified: 0 },
        items: [],
        nextCursor: null,
      });
      for (const key of listKeys)
        client.setQueryData(key, { pages: [page], pageParams: [null] });
      const limitsKey = importQueries.limits().queryKey;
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
