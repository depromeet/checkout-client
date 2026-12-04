import { useEffect, useRef } from 'react';

import {
  type InfiniteData,
  type QueryClient,
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  getImportItemsSchema,
  type ImportFilter,
  type ImportItemsPage,
} from '@/features/import/api/get-import-items.schema';
import {
  getImportLimitsSchema,
  type ImportLimits,
} from '@/features/import/api/get-import-limits.schema';
import {
  getImportStatusSchema,
  type ImportStatus,
} from '@/features/import/api/get-import-status.schema';
import type {
  ImportCard,
  ItemDailyLimit,
} from '@/features/import/api/import-card.schema';
import { retryItemSchema } from '@/features/import/api/retry-item.schema';
import { saveItemSchema } from '@/features/import/api/save-item.schema';
import { toSaveErrorKind } from '@/features/import/utils';
import { api } from '@/lib/api/client';

// 서버 `be/api-import.md` I-1 ~ I-5
export const IMPORT_API = {
  save: '/items',
  retry: (itemId: number) => `/items/${itemId}/retry`,
  items: '/import/items',
  limits: '/import/limits',
  status: '/import/items/status',
} as const;

/** 정리 상태 목록을 한 번에 받을 수 — 서버 기본값과 같다 (1~50) */
export const IMPORT_PAGE_SIZE = 20;

/** 가져오기 탭을 보는 동안 정리 전 · 정리 중 카드를 확인하는 간격 (IMPORT-03) */
export const STATUS_POLL_INTERVAL_MS = 5_000;

/**
 * 한도가 다시 채워지는 시각(`resetAt`)이 지난 뒤 한도를 다시 받기까지 더 기다리는 시간.
 * 서버와 시계가 조금 어긋나도 채워진 뒤의 값을 받게 한다
 */
const LIMIT_RESET_DELAY_MS = 1_000;

const IMPORT_FILTERS: readonly ImportFilter[] = ['ALL', 'UNCLASSIFIED'];

export const importKeys = {
  all: ['import'] as const,
  lists: () => ['import', 'items'] as const,
  list: (filter: ImportFilter) => ['import', 'items', filter] as const,
  limits: () => ['import', 'limits'] as const,
  status: (itemIds: readonly number[]) =>
    ['import', 'status', itemIds] as const,
};

/** I-2 의 `cursor`. 첫 쪽은 null */
type ImportPageParam = string | null;
const FIRST_PAGE: ImportPageParam = null;

type ImportListData = InfiniteData<ImportItemsPage, ImportPageParam>;

// ── 캐시 고치기 ───────────────────────────────────────
// 저장 · 다시 정리 · 상태 확인은 목록을 다시 받지 않고 받은 카드를 목록 캐시에 바로 넣는다 (스펙 I-2 "목록을 다시 부르지 않는다")

function updateCards(
  queryClient: QueryClient,
  filter: ImportFilter,
  update: (cards: ImportCard[], pageIndex: number) => ImportCard[],
) {
  queryClient.setQueryData<ImportListData>(importKeys.list(filter), (data) => {
    if (data === undefined) return data;
    return {
      ...data,
      pages: data.pages.map((page, index) => ({
        ...page,
        items: update(page.items, index),
      })),
    };
  });
}

/** 새로 저장한 카드를 전체 목록 맨 위에 붙인다 (PRD 4-1 화면 상태 '저장 성공') */
function prependCard(queryClient: QueryClient, card: ImportCard) {
  updateCards(queryClient, 'ALL', (cards, pageIndex) => {
    const rest = cards.filter((item) => item.itemId !== card.itemId);
    return pageIndex === 0 ? [card, ...rest] : rest;
  });
}

/** 같은 ID 의 카드를 두 목록에서 바꿔 끼운다 */
function replaceCards(queryClient: QueryClient, cards: readonly ImportCard[]) {
  const byId = new Map(cards.map((card) => [card.itemId, card]));
  for (const filter of IMPORT_FILTERS)
    updateCards(queryClient, filter, (items) =>
      items.map((item) => byId.get(item.itemId) ?? item),
    );
}

/** 정리 · 분류가 끝난 카드를 두 목록에서 뺀다 */
function removeCards(queryClient: QueryClient, itemIds: readonly number[]) {
  const removed = new Set(itemIds);
  for (const filter of IMPORT_FILTERS)
    updateCards(queryClient, filter, (items) =>
      items.filter((item) => !removed.has(item.itemId)),
    );
}

function updateLimit(
  queryClient: QueryClient,
  key: 'save' | 'retry',
  limit: ItemDailyLimit,
) {
  queryClient.setQueryData<ImportLimits>(importKeys.limits(), (data) =>
    data === undefined ? data : { ...data, [key]: limit },
  );
}

function applyStatus(queryClient: QueryClient, status: ImportStatus) {
  replaceCards(queryClient, status.items);
  removeCards(queryClient, status.completedItemIds);
  // 칩이 없어진 카드는 정리가 끝난 미분류다 — 미분류 목록에도 들어가야 해서 그 목록만 다시 받는다.
  // 카드가 목록에서 빠지는 시점은 PRD OQ-48 — 정해지면 여기를 다시 본다
  if (status.items.some((card) => card.chip === null))
    void queryClient.invalidateQueries({
      queryKey: importKeys.list('UNCLASSIFIED'),
    });
}

/** 한도가 다시 채워질 때까지 남은 시간(ms) */
function msUntilReset(resetAt: string, now: number) {
  return Math.max(Date.parse(resetAt) - now, 0) + LIMIT_RESET_DELAY_MS;
}

// ── 조회 ─────────────────────────────────────────────

/** I-2 정리 상태 목록. 최근 저장순, `fetchNextPage` 가 다음 쪽을 받는다 */
export function useImportItems(filter: ImportFilter) {
  return useInfiniteQuery({
    queryKey: importKeys.list(filter),
    queryFn: ({ pageParam, signal }) =>
      api.get(IMPORT_API.items, getImportItemsSchema, {
        query: { filter, cursor: pageParam, size: IMPORT_PAGE_SIZE },
        signal,
      }),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (page) => page.nextCursor,
  });
}

/** I-4 오늘 남은 한도. 다시 채워지는 시각(한국 시간 자정)이 지나면 저절로 다시 받는다 */
export function useImportLimits() {
  return useQuery({
    queryKey: importKeys.limits(),
    queryFn: ({ signal }) =>
      api.get(IMPORT_API.limits, getImportLimitsSchema, { signal }),
    refetchInterval: (query) =>
      query.state.data === undefined
        ? false
        : msUntilReset(query.state.data.save.resetAt, Date.now()),
  });
}

/**
 * I-5 정리 상태 확인. 정리 전 · 정리 중 카드의 ID(`pollingItemIds`)를 넘기면 5초마다 확인하고, 받은 카드를 목록 캐시에 넣는다.
 * 확인할 카드가 없으면 빈 배열 — 그때 쿼리는 꺼져 있다.
 * 화면을 떠나면 이 훅이 꺼지면서 확인도 멈춘다. 돌아오면 다시 시작한다 (스펙 I-5, PRD 4-1 제약).
 *
 * 정리가 끝난 카드가 있으면 `onCompleted` 를 그 ID 로 부른다 — 화면이 정리 완료 토스트를 띄운다.
 * 결과(`data`)로 돌려주지 않는 까닭: 끝난 카드가 빠지면 확인할 ID 가 바뀌어 쿼리 키가 바뀌고, 그 순간 결과도 사라진다
 */
export function useImportStatusPolling(
  itemIds: readonly number[],
  onCompleted: (itemIds: number[]) => void,
) {
  // 5초마다 도는 확인 안에서 가장 최근에 넘긴 함수를 부른다 — 함수가 바뀔 때마다 확인을 다시 시작하지 않으려고
  const onCompletedRef = useRef(onCompleted);
  useEffect(() => {
    onCompletedRef.current = onCompleted;
  });

  return useQuery({
    queryKey: importKeys.status(itemIds),
    queryFn:
      itemIds.length === 0
        ? skipToken
        : async ({ signal, client }) => {
            const status = await api.get(
              IMPORT_API.status,
              getImportStatusSchema,
              // 스펙은 쉼표로 잇는다 (예: 41,42,43)
              { query: { ids: itemIds.join(',') }, signal },
            );
            applyStatus(client, status);
            if (status.completedItemIds.length > 0)
              onCompletedRef.current(status.completedItemIds);
            return status;
          },
    refetchInterval: STATUS_POLL_INTERVAL_MS,
    // 확인하는 동안은 늘 서버 값을 본다
    staleTime: 0,
    gcTime: 0,
  });
}

// ── 변경 ─────────────────────────────────────────────

export interface SaveItemInput {
  url: string;
  /** 비었거나 공백만이면 서버가 메모 없음으로 저장한다 */
  memo: string;
}

/**
 * I-1 링크 저장. 새로 저장하면 전체 목록 맨 위에 붙이고 '오늘 N개 남음'을 고친다.
 * 이미 저장한 링크(`alreadySaved`)는 목록을 건드리지 않는다 — 화면이 결과의 `item` 으로 팝업을 띄운다.
 * 실패는 `toSaveErrorKind(error)` 로 화면 상태를 고른다.
 */
export function useSaveItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveItemInput) =>
      api.post(IMPORT_API.save, saveItemSchema, { body: input }),
    onSuccess: (result) => {
      if (!result.alreadySaved) prependCard(queryClient, result.item);
      updateLimit(queryClient, 'save', result.saveLimit);
    },
    // 한도 초과는 화면의 한도가 서버와 어긋났다는 뜻이다 — 다시 받아 입력을 끈다
    onError: (error) => {
      if (toSaveErrorKind(error) === 'limitExceeded')
        void queryClient.invalidateQueries({ queryKey: importKeys.limits() });
    },
  });
}

/** I-3 다시 정리하기. 받아들이면 카드가 정리 전으로 돌아간다. 서버는 아직 501 이다 */
export function useRetryItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: number) =>
      api.post(IMPORT_API.retry(itemId), retryItemSchema),
    onSuccess: (result) => {
      replaceCards(queryClient, [result.item]);
      updateLimit(queryClient, 'retry', result.retryLimit);
    },
    // 409(다시 정리할 수 없음) · 429(한도 소진)는 화면이 옛 상태를 보고 있다는 뜻이다 — 다시 받아 맞춘다
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: importKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: importKeys.limits() });
    },
  });
}
