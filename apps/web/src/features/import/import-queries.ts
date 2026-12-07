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

import type {
  ImportFilter,
  ImportItemsPage,
} from '@/features/import/api/get-import-items.schema';
import type { ImportLimits } from '@/features/import/api/get-import-limits.schema';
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
  hasNewUnclassified,
  msUntilReset,
  prependToPages,
  removeFromPages,
  replaceInPages,
  toSaveErrorKind,
} from '@/features/import/utils';

// 가져오기 쿼리 · 뮤테이션 훅 — 서버 호출은 import-api.ts, 판단 · 캐시 바꾸기 계산은 utils.ts 에 있다.
// 여기는 쿼리 키, 다시 부르는 간격, 받은 값을 목록 · 한도 캐시에 넣는 일만 한다.

/** 가져오기 탭을 보는 동안 정리 전 · 정리 중 카드를 확인하는 간격 (IMPORT-03) */
export const STATUS_POLL_INTERVAL_MS = 5_000;

const IMPORT_FILTERS: readonly ImportFilter[] = ['ALL', 'UNCLASSIFIED'];

export const importKeys = {
  all: ['import'] as const,
  lists: () => ['import', 'items'] as const,
  list: (filter: ImportFilter) => ['import', 'items', filter] as const,
  limits: () => ['import', 'limits'] as const,
  // 확인할 ID 는 키에 넣지 않는다 — `useImportStatusPolling` 주석 참고
  status: () => ['import', 'status'] as const,
};

/** I-2 의 `cursor`. 첫 쪽은 null */
type ImportPageParam = string | null;
const FIRST_PAGE: ImportPageParam = null;

type ImportListData = InfiniteData<ImportItemsPage, ImportPageParam>;

// ── 캐시 고치기 ───────────────────────────────────────
// 계산은 `utils.ts` 에 있다 — 여기서는 그 결과를 목록 캐시에 넣기만 한다

function updatePages(
  queryClient: QueryClient,
  filter: ImportFilter,
  update: (pages: ImportItemsPage[]) => ImportItemsPage[],
) {
  queryClient.setQueryData<ImportListData>(importKeys.list(filter), (data) =>
    data === undefined ? data : { ...data, pages: update(data.pages) },
  );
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

/** 정리 · 분류가 끝난 카드를 두 목록에서 뺀다 */
function removeCards(queryClient: QueryClient, itemIds: readonly number[]) {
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
  queryClient.setQueryData<ImportLimits>(importKeys.limits(), (data) =>
    data === undefined ? data : { ...data, [key]: limit },
  );
}

function applyStatus(queryClient: QueryClient, status: ImportStatus) {
  replaceCards(queryClient, status.items);
  removeCards(queryClient, status.completedItemIds);
  if (hasNewUnclassified(status))
    void queryClient.invalidateQueries({
      queryKey: importKeys.list('UNCLASSIFIED'),
    });
}

// ── 조회 ─────────────────────────────────────────────

/** I-2 정리 상태 목록. 최근 저장순, `fetchNextPage` 가 다음 쪽을 받는다 */
export function useImportItems(filter: ImportFilter) {
  return useInfiniteQuery({
    queryKey: importKeys.list(filter),
    queryFn: ({ pageParam, signal }) =>
      getImportItems({ filter, cursor: pageParam, signal }),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (page) => page.nextCursor,
  });
}

/** I-4 오늘 남은 한도. 다시 채워지는 시각(한국 시간 자정)이 지나면 저절로 다시 받는다 */
export function useImportLimits() {
  return useQuery({
    queryKey: importKeys.limits(),
    queryFn: ({ signal }) => getImportLimits(signal),
    refetchInterval: (query) =>
      query.state.data === undefined
        ? false
        : msUntilReset(query.state.data.save.resetAt, Date.now()),
  });
}

interface PollStatusContext {
  client: QueryClient;
  signal: AbortSignal;
  /** 정리가 끝난 카드가 있으면 그 ID 로 부른다 */
  onCompleted: (itemIds: number[]) => void;
}

/** 정리 상태를 한 번 확인하고, 받은 카드를 목록 캐시에 넣은 뒤 끝난 카드를 알린다 */
async function pollStatus(
  itemIds: readonly number[],
  { client, signal, onCompleted }: PollStatusContext,
) {
  const status = await getImportStatus(itemIds, signal);
  applyStatus(client, status);
  if (status.completedItemIds.length > 0) onCompleted(status.completedItemIds);
  return status;
}

/**
 * I-5 정리 상태 확인. 정리 전 · 정리 중 카드의 ID(`pollingItemIds`)를 넘기면 5초마다 확인하고, 받은 카드를 목록 캐시에 넣는다.
 * 확인할 카드가 없으면 빈 배열 — 그때 쿼리는 꺼져 있다.
 * 화면을 떠나면 이 훅이 꺼지면서 확인도 멈춘다. 돌아오면 다시 시작한다 (스펙 I-5, PRD 4-1 제약).
 *
 * 쿼리 키에 확인할 ID 를 넣지 않는다. 넣으면 카드가 끝나 ID 가 바뀔 때마다 새 쿼리가 생겨
 * 5초를 기다리지 않고 바로 다시 부른다 — 방금 받은 응답 바로 뒤라 새로 알 것이 없는 호출이다.
 * 키가 고정이면 5초 간격이 끊기지 않고, 다시 부를 때 TanStack 이 마지막 렌더의 queryFn(= 최신 ID)을 쓴다.
 *
 * 정리가 끝난 카드가 있으면 `onCompleted` 를 그 ID 로 부른다 — 화면이 정리 완료 토스트를 띄운다.
 * 결과(`data`)로 돌려주지 않는 까닭: 토스트는 응답마다 한 번만 띄워야 하는데, `data` 를 보고 띄우면 어느 응답을 이미 띄웠는지 따로 기억해야 한다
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

  // eslint-disable-next-line @tanstack/query/exhaustive-deps -- ID 가 바뀌어도 5초 간격을 잇게 키를 고정한다. queryFn 은 렌더마다 최신 ID 로 바뀐다(위 주석)
  return useQuery({
    queryKey: importKeys.status(),
    queryFn:
      itemIds.length === 0
        ? skipToken
        : ({ client, signal }) =>
            pollStatus(itemIds, {
              client,
              signal,
              onCompleted: (ids) => onCompletedRef.current(ids),
            }),
    refetchInterval: STATUS_POLL_INTERVAL_MS,
    // 실패해도 5초 뒤 다음 확인이 이어진다 — 앱 기본 재시도까지 받으면 실패 직후 1 · 2초 간격으로 더 부른다.
    // 스펙 I-5 웹 흐름 "5초는 앞 응답(실패 포함)을 받은 때부터 센다"
    retry: false,
    // 확인하는 동안은 늘 서버 값을 본다
    staleTime: 0,
    gcTime: 0,
  });
}

// ── 변경 ─────────────────────────────────────────────

/**
 * I-1 링크 저장. 새로 저장하면 전체 목록 맨 위에 붙이고 '오늘 N개 남음'을 고친다.
 * 이미 저장한 링크(`alreadySaved`)는 목록을 건드리지 않는다 — 화면이 결과의 `item` 으로 팝업을 띄운다.
 * 실패는 `toSaveErrorKind(error)` 로 화면 상태를 고른다.
 */
export function useSaveItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveItem,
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
    mutationFn: retryItem,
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
