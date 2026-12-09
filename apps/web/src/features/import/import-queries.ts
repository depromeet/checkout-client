import { useEffect, useEffectEvent } from 'react';

import {
  infiniteQueryOptions,
  matchQuery,
  type QueryClient,
  type QueryFunctionContext,
  type QueryKey,
  queryOptions,
  skipToken,
  useQueryClient,
} from '@tanstack/react-query';

import { syncSavedItemToChat } from '@/features/chat/chat-queries';
import { collectionQueries } from '@/features/collection/collection-queries';
import type {
  ImportFilter,
  ImportItemsPage,
} from '@/features/import/api/get-import-items.schema';
import type { ImportStatus } from '@/features/import/api/get-import-status.schema';
import type {
  ImportCard,
  ItemDailyLimit,
} from '@/features/import/api/import-card.schema';
import {
  getImportItems,
  getImportLimits,
  getImportStatus,
  retryItem,
  saveItem,
} from '@/features/import/import-api';
import {
  msUntilReset,
  prependToPages,
  removeFromPages,
  replaceInPages,
  statusChanges,
  statusPollInterval,
  toSaveErrorKind,
  withCounts,
} from '@/features/import/utils';
import { useSingleFlightMutation } from '@/lib/query/useSingleFlightMutation';

// 가져오기 조회 팩토리 · 뮤테이션 훅 — 서버 호출은 import-api.ts, 판단 · 캐시 바꾸기 계산은 utils.ts 에 있다.
// 여기는 쿼리 키, 다시 부르는 간격, 받은 값을 목록 · 한도 캐시에 넣는 일만 한다.
// 조회는 화면이 바로 부른다 — 목록은 `useSuspenseInfiniteQuery(importQueries.items(filter))`, 한도는 `useSuspenseQuery(importQueries.limits())`,
// 정리 상태 확인은 `useQuery(importQueries.status(ids, lastSavedAt))` + `useApplyImportStatus(onCompleted)` (C-23 · C-26 · C-17 예외)

const IMPORT_FILTERS: readonly ImportFilter[] = ['ALL', 'UNCLASSIFIED'];
const ALL_KEY = ['import'] as const;
const LISTS_KEY = [...ALL_KEY, 'items'] as const;

/** I-2 의 `cursor`. 첫 쪽은 null */
type ImportPageParam = string | null;
const FIRST_PAGE: ImportPageParam = null;

/**
 * 확인할 ID 가 바뀌어 새로 생긴 상태 확인 쿼리가 처음 갖는 값. 빈 결과라 받은 것이 없다.
 * 이 값을 "방금 받은 것"으로 두어(`initialDataUpdatedAt` · `staleTime`) 새 쿼리가 바로 부르지 않고 확인 간격(`statusPollInterval`) 뒤에 처음 부른다 —
 * 저장 직후에는 1초, 그 밖에는 5초. 서버 명세 I-5 웹 흐름 "간격은 앞 응답을 받은 때부터 센다" — ID 는 응답을 받거나 목록이 바뀐 바로 뒤에 바뀐다
 */
const NOTHING_CHECKED: ImportStatus = {
  items: [],
  completedItemIds: [],
  counts: null,
};

export const importQueries = {
  all: ALL_KEY,
  /** I-2 정리 상태 목록. 최근 저장순, `fetchNextPage` 가 다음 쪽을 받는다 */
  items: (filter: ImportFilter) =>
    infiniteQueryOptions({
      queryKey: [...LISTS_KEY, filter],
      queryFn: ({
        pageParam,
        signal,
      }: QueryFunctionContext<QueryKey, ImportPageParam>) =>
        getImportItems({ filter, cursor: pageParam, signal }),
      initialPageParam: FIRST_PAGE,
      getNextPageParam: (page) => page.nextCursor,
    }),
  /** I-4 오늘 남은 한도. 다시 채워지는 시각(한국 시간 자정)이 지나면 저절로 다시 받는다 */
  limits: () =>
    queryOptions({
      queryKey: [...importQueries.all, 'limits'],
      queryFn: ({ signal }) => getImportLimits(signal),
      refetchInterval: (query) =>
        query.state.data === undefined
          ? false
          : msUntilReset(query.state.data.save.resetAt, Date.now()),
    }),
  /**
   * I-5 정리 상태 확인. 확인할 카드의 ID(`pollingItemIds`)를 넘기면 5초마다 확인한다.
   * 링크를 저장한 뒤 10초 동안은 1초마다 확인한다 — 방금 담은 카드의 정리 시작을 빨리 보인다(서버 파트 확인).
   * `lastSavedAt` 은 마지막으로 링크를 저장한 시각, 없으면 null. 간격은 부를 때마다 지금 시각으로 다시 정해 10초가 지나면 저절로 5초가 된다
   * 확인할 카드가 없으면 빈 배열 — 키에 ID 없이 조회를 끈다(C-23).
   * 화면을 떠나면 쿼리가 꺼지면서 확인도 멈춘다. 돌아오면 다시 시작한다 (스펙 I-5, PRD 4-1 제약).
   * ID 가 바뀌면 키가 바뀌어 앞 쿼리의 보내는 중인 요청은 취소된다 — 한 번에 하나만 보낸다.
   * 받은 카드를 목록에 넣고 정리 완료를 알리는 일은 `useApplyImportStatus` 가 한다 — queryFn 은 값만 돌려준다
   */
  status: (itemIds: readonly number[], lastSavedAt: number | null) =>
    queryOptions({
      queryKey:
        itemIds.length === 0
          ? [...importQueries.all, 'status']
          : [...importQueries.all, 'status', itemIds],
      queryFn:
        itemIds.length === 0
          ? skipToken
          : ({ signal }) => getImportStatus(itemIds, signal),
      initialData: NOTHING_CHECKED,
      initialDataUpdatedAt: () => Date.now(),
      staleTime: () => statusPollInterval(lastSavedAt, Date.now()),
      refetchInterval: () => statusPollInterval(lastSavedAt, Date.now()),
      // 실패해도 다음 간격 뒤 확인이 이어진다 — 앱 기본 재시도까지 받으면 실패 직후 1 · 2초 간격으로 더 부른다.
      // 스펙 I-5 웹 흐름 "간격은 앞 응답(실패 포함)을 받은 때부터 센다"
      retry: false,
      gcTime: 0,
    }),
};

/** ID 와 상관없이 모든 정리 상태 확인 쿼리 — 구독에서 어느 쿼리의 응답인지 알아볼 때 쓴다 */
const STATUS_QUERIES = { queryKey: [...importQueries.all, 'status'] };

// ── 캐시 고치기 ───────────────────────────────────────
// 계산은 `utils.ts` 에 있다 — 여기서는 그 결과를 목록 캐시에 넣기만 한다

function updatePages(
  queryClient: QueryClient,
  filter: ImportFilter,
  update: (pages: ImportItemsPage[]) => ImportItemsPage[],
) {
  queryClient.setQueryData(importQueries.items(filter).queryKey, (data) =>
    data === undefined ? data : { ...data, pages: update(data.pages) },
  );
}

/** 두 목록 캐시에 있는 카드 전부 — 상태 확인 응답과 비교할 때 쓴다 */
function cachedCards(queryClient: QueryClient): ImportCard[] {
  return IMPORT_FILTERS.flatMap((filter) => {
    const data = queryClient.getQueryData(importQueries.items(filter).queryKey);
    return data === undefined ? [] : data.pages.flatMap((page) => page.items);
  });
}

/** 새로 저장한 카드를 전체 목록 맨 위에 붙인다 */
function prependCard(queryClient: QueryClient, card: ImportCard) {
  updatePages(queryClient, 'ALL', (pages) => prependToPages(pages, card));
}

/** 같은 ID 의 카드를 두 목록에서 바꿔 끼운다 */
function replaceCards(queryClient: QueryClient, cards: readonly ImportCard[]) {
  for (const filter of IMPORT_FILTERS)
    updatePages(queryClient, filter, (pages) => replaceInPages(pages, cards));
}

/** 카드를 두 목록에서 뺀다 — 정리 · 분류가 끝났을 때, 컬렉션 상세에서 지웠을 때(S-10) */
export function removeImportCards(
  queryClient: QueryClient,
  itemIds: readonly number[],
) {
  for (const filter of IMPORT_FILTERS)
    updatePages(queryClient, filter, (pages) =>
      removeFromPages(pages, itemIds),
    );
}

function updateLimit(
  queryClient: QueryClient,
  key: 'save' | 'retry',
  limit: ItemDailyLimit,
) {
  queryClient.setQueryData(importQueries.limits().queryKey, (data) =>
    data === undefined ? data : { ...data, [key]: limit },
  );
}

/** 정리 상태 목록의 전체 · 미분류를 다시 받는다 */
export function invalidateImportLists(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: LISTS_KEY });
}

function refetchLimits(queryClient: QueryClient) {
  void queryClient.invalidateQueries({
    queryKey: importQueries.limits().queryKey,
  });
}

/**
 * 상태 확인 응답을 목록 캐시에 넣는다. 고르기 전에 지금 목록과 비교해, 이번 응답으로 새로 끝난 카드만 돌려준다(`statusChanges`).
 * 목록에 없는 카드는 더하지 않고, 끝난 카드는 두 목록에서 뺀다. 탭 개수는 받은 `counts` 로 바꾼다
 */
function applyStatus(queryClient: QueryClient, status: ImportStatus) {
  const changes = statusChanges(cachedCards(queryClient), status);
  replaceCards(queryClient, status.items);
  removeImportCards(queryClient, status.completedItemIds);
  const { counts } = status;
  if (counts !== null)
    for (const filter of IMPORT_FILTERS)
      updatePages(queryClient, filter, (pages) => withCounts(pages, counts));
  if (changes.refetchUnclassified)
    void queryClient.invalidateQueries({
      queryKey: importQueries.items('UNCLASSIFIED').queryKey,
    });
  // 미분류로 정리가 끝난 저장물도 컬렉션에 들어간다(S-1 · S-2).
  if (changes.completedItemIds.length > 0 || changes.refetchUnclassified) {
    void queryClient.invalidateQueries({ queryKey: collectionQueries.lists });
    void queryClient.invalidateQueries({
      queryKey: collectionQueries.summary().queryKey,
    });
  }
  return changes.completedItemIds;
}

// ── 정리 상태 확인 ────────────────────────────────────

/**
 * 정리 상태 확인(I-5) 응답을 받을 때마다 목록 캐시에 넣고, 이번에 정리가 끝난 카드가 있으면 `onCompleted` 를 그 ID 로 부른다 —
 * 화면이 정리 완료 토스트를 띄운다. 화면이 `useQuery(importQueries.status(ids, lastSavedAt))` 옆에서 부른다.
 *
 * 쿼리 캐시의 받음 알림을 구독한다(C-18) — 처음 그릴 때 · 다시 들어올 때 · StrictMode 에서는 돌지 않고 새 응답마다 한 번 돈다.
 * `onCompleted` 는 구독 콜백 안에서 불려 토스트 state 를 바꿔도 된다(효과 본문이 아니다).
 * `onCompleted` 는 `useEffectEvent` 로 감싸 늘 최신 함수를 부른다 — 어떤 함수를 넘겨도 구독은 `queryClient` 가 바뀔 때만 다시 건다.
 * 직접 넣은 값(`setQueryData`, `manual`)은 서버 응답이 아니라 건너뛴다.
 * 확인할 ID 가 바뀌면 키도 바뀌어 해시 하나로 고를 수 없다 — 키 앞부분(`['import', 'status']`)으로 고른다.
 * 같은 응답을 두 번 반영해도 알림 · 다시 받기가 되풀이되지 않게 목록과 비교해 고른다(`statusChanges`)
 */
export function useApplyImportStatus(onCompleted: (itemIds: number[]) => void) {
  const queryClient = useQueryClient();
  const handleCompleted = useEffectEvent(onCompleted);
  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'success') return;
        if (event.action.manual === true) return;
        if (!matchQuery(STATUS_QUERIES, event.query)) return;
        const status = queryClient.getQueryData<ImportStatus>(
          event.query.queryKey,
        );
        if (status === undefined) return;
        const completed = applyStatus(queryClient, status);
        if (completed.length > 0) handleCompleted(completed);
      }),
    [queryClient],
  );
}

// ── 변경 ─────────────────────────────────────────────

/**
 * 뮤테이션 키 — 진행 중인 같은 요청을 찾아 연타를 거른다 (useSingleFlightMutation).
 * 상태 확인 간격을 정할 때 마지막 저장 시각도 이 키로 뮤테이션 캐시에서 찾는다(C-27)
 */
export const importMutationKeys = {
  save: ['import', 'save'] as const,
  retry: ['import', 'retry'] as const,
};

/**
 * I-1 링크 저장. 새로 저장하면 전체 목록 맨 위에 붙이고 '오늘 N개 남음'을 고친다.
 * 새로 저장하면 채팅에도 알린다(`syncSavedItemToChat`) — 저장물이 0개였으면 인사 문구로 바뀌고 보내기가 켜진다(PRD CHAT-05).
 * 이미 저장한 링크(`alreadySaved`)는 목록을 건드리지 않는다 — 화면이 결과의 `item` 으로 팝업을 띄운다.
 * 실패는 `toSaveErrorKind(error)` 로 화면 상태를 고른다.
 */
export function useSaveItem() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: importMutationKeys.save,
    mutationFn: saveItem,
    onSuccess: (result) => {
      if (!result.alreadySaved) {
        prependCard(queryClient, result.item);
        void syncSavedItemToChat(queryClient);
      }
      updateLimit(queryClient, 'save', result.saveLimit);
    },
    // 한도 초과는 화면의 한도가 서버와 어긋났다는 뜻이다 — 다시 받아 입력을 끈다
    onError: (error) => {
      if (toSaveErrorKind(error) === 'limitExceeded')
        refetchLimits(queryClient);
    },
  });
}

/**
 * I-3 다시 정리하기. 받아들이면 카드가 정리 전으로 돌아간다.
 * 저장물 상세도 다시 받는다 — 카테고리가 없으면 정리 전, 있으면 `retry` 가 `IN_PROGRESS` 가 된다(spec 컬렉션 6절 저장물 상세 6).
 * 상세를 다시 받을 때까지 기다려 끝내, 그 사이 상세 버튼이 다시 누를 수 있는 모양으로 돌아가지 않게 한다
 */
export function useRetryItem() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: importMutationKeys.retry,
    mutationFn: retryItem,
    onSuccess: (result, itemId) => {
      replaceCards(queryClient, [result.item]);
      updateLimit(queryClient, 'retry', result.retryLimit);
      return refetchDetail(queryClient, itemId);
    },
    // 409(다시 정리할 수 없음) · 429(한도 소진)는 화면이 옛 상태를 보고 있다는 뜻이다 — 다시 받아 맞춘다
    onError: (_error, itemId) => {
      invalidateImportLists(queryClient);
      refetchLimits(queryClient);
      void refetchDetail(queryClient, itemId);
    },
  });
}

function refetchDetail(queryClient: QueryClient, itemId: number) {
  return queryClient.invalidateQueries({
    queryKey: collectionQueries.detail(itemId).queryKey,
  });
}
