import { useEffect } from 'react';

import {
  infiniteQueryOptions,
  matchQuery,
  type QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import type { ViewItemRequest } from '@/features/collection/api/view-item.schema';
import {
  chooseItemCategory,
  deleteItem,
  getAttentionItems,
  getCategories,
  getItem,
  getItemInsight,
  getItems,
  getItemStatuses,
  getItemSummary,
  reclassifyItem,
  recordItemView,
  retryAllItems,
  setItemBookmark,
  updateItemMemo,
} from '@/features/collection/collection-api';
import {
  type BookmarkAction,
  type BookmarkPress,
  type BookmarkRequest,
  bookmarkCountDelta,
  findBookmarked,
  hasOrganizingChange,
  isDetailInProgress,
  isFirstBookmarkPress,
  nextBookmarkAction,
  shiftSummaryBookmarkCount,
} from '@/features/collection/utils';
import type { CategoryCode } from '@/lib/api/collection-item.schema';
import type { AttentionGroup } from '@/lib/api/get-attention-items.schema';
import type { ItemFilter, ListConditions } from '@/lib/api/get-items.schema';
import { openItem } from '@/lib/api/open-item';
import {
  cachedLists,
  findListCard,
  type ItemListData,
  moveListItemCategory,
  patchCollectionItem,
  removeAttentionItem,
  removeListItem,
  shiftCategoryCount,
  shiftListCount,
  syncOpenedCollectionItem,
} from '@/lib/query/collection-cache';
import { invalidateImportLists } from '@/lib/query/import-cache';
import { syncDeletedItem } from '@/lib/query/item-cache';
import { collectionKeys } from '@/lib/query/item-cache-keys';
import { invalidateItemLimits, setItemLimit } from '@/lib/query/item-queries';
import { useSingleFlightMutation } from '@/lib/query/useSingleFlightMutation';

// 컬렉션 조회 팩토리와 뮤테이션 훅 — 서버 호출은 collection-api.ts, 판단 · 캐시 계산은 utils.ts 에 있다.
// 여기는 쿼리 키 · 조회와 받은 값을 캐시에 넣는 일만 한다.
// 화면은 조회 팩토리를 `useSuspenseQuery` · `useSuspenseInfiniteQuery` 로 바로 부른다 (C-23 · C-26)

/** S-2 의 `cursor`. 첫 쪽은 null */
type ItemPageParam = string | null;
const FIRST_PAGE: ItemPageParam = null;
const DETAIL_POLL_INTERVAL_MS = 5_000;
const INSIGHT_STALE_MS = 5_000;
const ATTENTION_STALE_MS = 5_000;
// 탭으로 돌아오면 신선한 동안(staleTime)에도 다시 받는다 — 다른 탭에서 지우거나 바꾼 저장물이 남지 않게(#299, COMMON-02)
const REFETCH_ON_RETURN = 'always';

export const collectionQueries = {
  /** 컬렉션 전체 — 무효화용 */
  all: collectionKeys.all,
  /** 목록 셋 모두 — 무효화 · 취소용 */
  lists: collectionKeys.lists,

  /**
   * S-1 현황 — 전체 · 북마크 · 카테고리별 · 확인이 필요한 정보 · 정리 중인 개수와 최근 저장한 정보.
   * 정리 중일 때 5초마다 다시 받는 것은 동의 상태를 아는 대시보드가 붙인다(`summaryPollInterval`)
   */
  summary: () =>
    queryOptions({
      queryKey: collectionKeys.summary,
      queryFn: ({ signal }) => getItemSummary(signal),
      refetchOnWindowFocus: REFETCH_ON_RETURN,
    }),

  /**
   * S-15 인사이트 한 줄. 보여 줄 인사이트가 없으면 null.
   * 대시보드에 들어올 때마다 새로 받는다 — 0 으로 두면 현황을 기다리며 미리 받은 바로 뒤에 한 번 더 받는다.
   * 정리가 끝나 개수가 바뀌었을 때는 `useSyncOrganizedItems` 가 다시 받는다
   */
  insight: () =>
    queryOptions({
      queryKey: [...collectionKeys.all, 'insight'] as const,
      queryFn: ({ signal }) => getItemInsight(signal),
      staleTime: INSIGHT_STALE_MS,
    }),

  /**
   * S-2 목록. 최근 저장순, `fetchNextPage` 가 다음 쪽을 받는다.
   * 개수(`count` · `counts`)는 첫 쪽에만 온다 — 화면은 `data.pages[0]` 의 값을 쓴다
   */
  list: (filter: ItemFilter, conditions: ListConditions = {}) =>
    infiniteQueryOptions({
      queryKey: collectionKeys.list(filter, conditions),
      // `FIRST_PAGE` 만 보면 쪽 번호가 null 로 좁혀져, 받는 쪽 타입을 적어 둔다
      queryFn: ({
        pageParam,
        signal,
      }: {
        pageParam: ItemPageParam;
        signal: AbortSignal;
      }) => getItems({ filter, conditions, cursor: pageParam, signal }),
      initialPageParam: FIRST_PAGE,
      getNextPageParam: (page) => page.nextCursor,
      refetchOnWindowFocus: REFETCH_ON_RETURN,
    }),

  /**
   * S-13 확인이 필요한 정보 한 묶음. 묶음마다 이어 불러온다. 개수(`counts`)는 첫 쪽에만 온다.
   * 들어올 때마다 새로 받는다 — 모두 해결하고 나갔다가 새로 생겨 다시 들어왔는데, 앞서 받은 0개로 다시 내보내지 않게
   */
  attention: (group: AttentionGroup) =>
    infiniteQueryOptions({
      queryKey: collectionKeys.attention(group),
      queryFn: ({
        pageParam,
        signal,
      }: {
        pageParam: ItemPageParam;
        signal: AbortSignal;
      }) => getAttentionItems({ group, cursor: pageParam, signal }),
      initialPageParam: FIRST_PAGE,
      getNextPageParam: (page) => page.nextCursor,
      staleTime: ATTENTION_STALE_MS,
      refetchOnWindowFocus: REFETCH_ON_RETURN,
    }),

  /**
   * S-3 저장물 상세. 조회 기록은 남기지 않아 몇 번을 불러도 된다 — 조회 기록은 S-11 로 따로 보낸다.
   * 없는 · 지운 · 다른 회원의 저장물이면 404 `ITEM_NOT_FOUND` (영구 실패라 재시도하지 않는다)
   */
  detail: (itemId: number) =>
    queryOptions({
      queryKey: collectionKeys.detail(itemId),
      queryFn: ({ signal }) => getItem(itemId, signal),
      // 정리 전 · 정리 중 · 재분류 중 · 다시 정리 중(카테고리 있는 정리 실패)이면 끝날 때까지 5초마다 다시 받는다
      // (spec 6절 저장물 상세 5 · 6, 정리 전 · 정리 중은 #269)
      refetchInterval: ({ state }) =>
        state.data !== undefined && isDetailInProgress(state.data)
          ? DETAIL_POLL_INTERVAL_MS
          : false,
    }),

  /** S-12 정리 상태 확인. 지웠거나 없는 저장물은 `items` 에서 빠진다 */
  statuses: (itemIds: readonly number[]) =>
    queryOptions({
      queryKey: [...collectionKeys.all, 'statuses', itemIds] as const,
      queryFn: ({ signal }) => getItemStatuses(itemIds, signal),
    }),

  /** S-8 고를 수 있는 카테고리. 서버가 고정 8개를 주므로 한 번 받으면 다시 받지 않는다 */
  categories: () =>
    queryOptions({
      queryKey: [...collectionKeys.all, 'categories'] as const,
      queryFn: ({ signal }) => getCategories(signal),
      staleTime: Infinity,
    }),
};

/** 뮤테이션 키 — 같은 저장물의 북마크 요청을 뮤테이션 캐시에서 찾는다. 앞부분은 팩토리 키 (C-23) */
export const COLLECTION_BOOKMARK_MUTATION_KEY = [
  ...collectionQueries.all,
  'bookmark',
] as const;
export const bookmarkMutationKey = (itemId: number) =>
  [...COLLECTION_BOOKMARK_MUTATION_KEY, itemId] as const;

/**
 * 저장물마다 진행 중인 같은 변경을 찾아 연타를 거른다(useSingleFlightMutation) — 변수에 저장물 id 가 없어 키에 넣는다.
 * 상세는 메모 · 카테고리 요청의 404 를 이 키로 찾아 없는 저장물로 정리한다
 */
export const itemMutationKeys = {
  updateMemo: (itemId: number) =>
    [...collectionQueries.all, 'update-memo', itemId] as const,
  chooseCategory: (itemId: number) =>
    [...collectionQueries.all, 'choose-category', itemId] as const,
  recordView: (itemId: number) =>
    [...collectionQueries.all, 'record-view', itemId] as const,
  reclassify: (itemId: number) =>
    [...collectionQueries.all, 'reclassify', itemId] as const,
};

/** S-10 삭제 — 삭제 토스트가 뮤테이션 캐시에서 이 키의 성공을 찾는다 */
export const COLLECTION_DELETE_MUTATION_KEY = [
  ...collectionQueries.all,
  'delete',
] as const;
export const deleteMutationKey = (itemId: number) =>
  [...COLLECTION_DELETE_MUTATION_KEY, itemId] as const;

// ── 캐시 고치기 ───────────────────────────────────────
// 무엇으로 바꿀지는 `utils.ts` 의 순수 함수가 정하고, 여기서는 캐시에 잇기만 한다 (C-44)

function cachedBookmarked(queryClient: QueryClient, itemId: number) {
  return findBookmarked(
    itemId,
    queryClient.getQueryData(collectionQueries.detail(itemId).queryKey),
    queryClient.getQueryData(collectionQueries.summary().queryKey),
    cachedLists(queryClient),
  );
}

/** 이 저장물의 북마크를 `bookmarked` 로 바꾸고 북마크 개수를 맞춘다. 캐시가 이미 그 상태면 그대로 둔다 */
function setBookmarked(
  queryClient: QueryClient,
  itemId: number,
  bookmarked: boolean,
) {
  const delta = bookmarkCountDelta(
    cachedBookmarked(queryClient, itemId),
    bookmarked,
  );
  if (delta === 0) return;

  patchCollectionItem(queryClient, itemId, { bookmarked });
  queryClient.setQueryData(collectionQueries.summary().queryKey, (summary) =>
    summary === undefined ? summary : shiftSummaryBookmarkCount(summary, delta),
  );
  const card = findListCard(cachedLists(queryClient), itemId);
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionQueries.list('BOOKMARKED').queryKey },
    (data) => (data === undefined ? data : shiftListCount(data, delta, card)),
  );
}

/** 진열대에서 이 저장물을 앞 카테고리에서 빼고 새 카테고리에 더한다. 상세가 없으면 앞 카테고리를 몰라 그대로 둔다 */
function moveCategoryCount(
  queryClient: QueryClient,
  itemId: number,
  nextCode: string,
) {
  const detail = queryClient.getQueryData(
    collectionQueries.detail(itemId).queryKey,
  );
  if (detail === undefined) return;
  const previousCode = detail.category === null ? null : detail.category.code;
  queryClient.setQueryData(collectionQueries.summary().queryKey, (summary) =>
    summary === undefined
      ? summary
      : shiftCategoryCount(
          shiftCategoryCount(summary, previousCode, -1),
          nextCode,
          1,
        ),
  );
}

function isBookmarkPress(context: unknown): context is BookmarkPress {
  return (
    typeof context === 'object' &&
    context !== null &&
    'first' in context &&
    typeof context.first === 'boolean' &&
    'before' in context &&
    (typeof context.before === 'boolean' || context.before === null)
  );
}

/**
 * 이 저장물의 북마크 요청 줄 — 뮤테이션 캐시에서 누른 순서대로 읽는다.
 * 줄을 모듈 전역에 따로 들지 않는다 — 서버에서 요청 사이에 남고 캐시와 어긋난다 (C-27)
 */
function bookmarkRequests(
  queryClient: QueryClient,
  itemId: number,
): BookmarkRequest[] {
  return queryClient
    .getMutationCache()
    .findAll({ mutationKey: bookmarkMutationKey(itemId), exact: true })
    .map(({ state }) => ({
      bookmarked: state.variables === true,
      // 캐시에 들어온 요청은 바로 실행되므로 idle 은 곧 pending 이다
      status: state.status === 'idle' ? 'pending' : state.status,
      press: isBookmarkPress(state.context) ? state.context : null,
    }));
}

// ── 정리 결과 반영 ────────────────────────────────────

/**
 * 현황(S-1)을 새로 받아 정리 결과가 달라졌으면 인사이트(S-15) · 목록(S-2) · 확인이 필요한 정보(S-13)를 다시 받는다.
 * 대시보드 · 목록 · 확인이 필요한 정보가 현황 조회 옆에서 부른다.
 * 쿼리 캐시의 받음 알림을 구독한다(C-18) — 처음 그릴 때 · StrictMode 에서는 돌지 않고 새 응답마다 한 번 돈다.
 * 직접 고친 값(`setQueryData`, `manual`)은 서버 응답이 아니라 다음에 견줄 값으로만 쓴다
 */
export function useSyncOrganizedItems() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const { queryKey } = collectionQueries.summary();
    let before = queryClient.getQueryData(queryKey);
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'success') return;
      if (!matchQuery({ queryKey, exact: true }, event.query)) return;
      const after = queryClient.getQueryData(queryKey);
      if (after === undefined) return;
      const isChanged =
        event.action.manual !== true && hasOrganizingChange(before, after);
      before = after;
      if (!isChanged) return;
      void queryClient.invalidateQueries({
        queryKey: collectionQueries.insight().queryKey,
      });
      void queryClient.invalidateQueries({ queryKey: collectionQueries.lists });
      void queryClient.invalidateQueries({
        queryKey: collectionKeys.attentions,
      });
    });
  }, [queryClient]);
}

/**
 * S-15 인사이트만 다시 받기 — 실패 화면의 [다시 불러오기]. 서버를 바꾸지는 않지만 누를 때 한 번 하고 끝나는 일이라 뮤테이션으로 둔다.
 * 결과는 같은 조회(`collectionQueries.insight`)에 남아 화면이 그것을 그린다. 받는 중에 나가면 끊기고, 돌아오면 화면이 새로 받는다.
 * 누른 사람이 기다리니 되풀이하거나 연결을 기다리지 않고 바로 결과를 준다
 */
export function useRetryInsight() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: [...collectionQueries.all, 'retry-insight'],
    mutationFn: () =>
      queryClient.fetchQuery({
        ...collectionQueries.insight(),
        retry: false,
        networkMode: 'always',
      }),
  });
}

// ── 저장 ─────────────────────────────────────────────

/**
 * S-5 북마크 켜기(`true`) · 끄기(`false`). 누르는 순간 화면이 바뀌고, 실패하면 되돌린다.
 * 연달아 눌렀을 때 언제 무엇으로 되돌릴지는 `nextBookmarkAction` 이 정한다.
 * 화면은 뮤테이션 캐시에서 저장물별 마지막 실패를 확인해 토스트를 띄운다.
 *
 * 북마크 목록은 이 저장물의 마지막 결과를 받은 뒤 한 번 고친다 — 최종이 꺼짐이면 그 카드를 빼고
 * (디자인 · 서버 논의 12/7), 켜짐이면 어디에 끼울지 웹이 알 수 없어 다시 받는다.
 * 중간 결과에서 고치면 뒤 요청이 아직 안 끝나 서버와 다른 목록을 받거나 꺼진 카드가 남는다
 */
export function useToggleBookmark(itemId: number) {
  const queryClient = useQueryClient();

  /** 결과를 받은 요청에 대해 할 일을 정해 캐시에 반영한다 */
  const settle = (succeeded: boolean) => {
    applyBookmarkAction(
      queryClient,
      itemId,
      nextBookmarkAction(bookmarkRequests(queryClient, itemId), succeeded),
    );
  };

  return useMutation({
    mutationKey: bookmarkMutationKey(itemId),
    // 같은 저장물의 요청은 앞 요청의 응답을 받은 뒤 보낸다(S-5).
    // `nextBookmarkAction` 은 결과가 누른 순서대로 온다는 이 전제에 기댄다 — 지우면 되돌리기가 틀린다 (C-44)
    scope: { id: bookmarkMutationKey(itemId).join('-') },
    mutationFn: (bookmarked: boolean) => setItemBookmark(itemId, bookmarked),
    // `onMutate` 는 줄과 상관없이 바로 돈다 — 연달아 눌러도 화면은 바로 바뀐다
    onMutate: async (bookmarked): Promise<BookmarkPress> => {
      // 기록은 await 앞에서 — 기다리는 사이 바꾼 값이 아니라 누른 순간의 값
      const press: BookmarkPress = {
        first: isFirstBookmarkPress(bookmarkRequests(queryClient, itemId)),
        before: cachedBookmarked(queryClient, itemId),
      };
      // 받는 중인 조회가 끝나며 바꾼 값을 덮지 않게 먼저 멈춘다
      await Promise.all([
        queryClient.cancelQueries({
          queryKey: collectionQueries.detail(itemId).queryKey,
        }),
        queryClient.cancelQueries({
          queryKey: collectionQueries.summary().queryKey,
        }),
        queryClient.cancelQueries({ queryKey: collectionQueries.lists }),
      ]);
      setBookmarked(queryClient, itemId, bookmarked);
      return press;
    },
    onSuccess: () => settle(true),
    onError: () => settle(false),
  });
}

/** `nextBookmarkAction` 이 돌려준 할 일을 캐시에 반영한다 */
function applyBookmarkAction(
  queryClient: QueryClient,
  itemId: number,
  action: BookmarkAction,
) {
  if (action.type === 'none') return;
  if (action.type === 'refetch') {
    void queryClient.invalidateQueries({ queryKey: collectionQueries.all });
    return;
  }
  if (action.revert) setBookmarked(queryClient, itemId, action.bookmarked);
  if (action.bookmarked) {
    void queryClient.invalidateQueries({
      queryKey: collectionQueries.list('BOOKMARKED').queryKey,
    });
    return;
  }
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionQueries.list('BOOKMARKED').queryKey },
    (data) => (data === undefined ? data : removeListItem(data, itemId)),
  );
}

/**
 * S-6 메모 쓰기 · 고치기 · 지우기. `null` · 빈 문자열 · 공백만이면 지운다.
 * 지운 뒤 실행 취소는 지우기 전 메모로 다시 부른다 (INSIGHT-05).
 * 캐시는 응답의 메모로 고친다 — 서버가 앞뒤 공백을 빼고, 지웠으면 null 로 돌려준다.
 * 실패(`ITEM_MEMO_TOO_LONG` · `ITEM_MEMO_NOT_EDITABLE` 등)는 화면이 `onError` 로 알린다
 */
export function useUpdateItemMemo(itemId: number) {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: itemMutationKeys.updateMemo(itemId),
    // 같은 저장물의 메모 요청은 누른 차례대로 보낸다 — 칸을 벗어나며 보낸 저장과 바로 누른 휴지통이 뒤바뀌어 지운 메모가 되살아나지 않게
    scope: { id: itemMutationKeys.updateMemo(itemId).join('-') },
    mutationFn: (memo: string | null) => updateItemMemo(itemId, memo),
    onSuccess: ({ memo }) => {
      patchCollectionItem(queryClient, itemId, { memo });
      // 분류를 시작하면 정리 중인 개수가 는다(S-1)
      void queryClient.invalidateQueries({
        queryKey: collectionQueries.summary().queryKey,
      });
      // 메모가 생기면 확인이 필요한 정보에서 빠지고, 지우면 다시 들어온다(S-13)
      if (memo === null)
        void queryClient.invalidateQueries({
          queryKey: collectionKeys.attentions,
        });
      else removeAttentionItem(queryClient, itemId);
      // 메모를 바꾸면 서버가 재분류 버튼을 바꾸고, 정리 실패 저장물은 메모로 자동 분류를 시작한다(S-6) — 상세를 다시 받아
      // 분류 중이면 5초 확인이 붙는다. 가져오기 정리 상태 카드도 메모 · 분류 상태를 보여 줘 다시 받는다
      invalidateImportLists(queryClient);
      return queryClient.invalidateQueries({
        queryKey: collectionQueries.detail(itemId).queryKey,
      });
    },
  });
}

/**
 * S-7 카테고리 직접 고르기. 상세 · 목록 카드 · 진열대의 카테고리 개수를 바로 고친다.
 * 고르면 서버가 재분류 버튼 · 결과도 바꾸므로(S-7) 상세를 다시 받는다.
 * 카테고리 없는 정리 실패 저장물은 고르면 컬렉션에 들어가고(S-7) 가져오기 정리 상태에서 빠져, 컬렉션 · 가져오기 목록도 다시 받는다.
 * 실패(`ITEM_CATEGORY_NOT_EDITABLE` 등)는 화면이 `onError` 로 알린다
 */
export function useChooseItemCategory(itemId: number) {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: itemMutationKeys.chooseCategory(itemId),
    mutationFn: (category: CategoryCode) =>
      chooseItemCategory(itemId, category),
    onSuccess: ({ category }) => {
      moveCategoryCount(queryClient, itemId, category.code);
      moveListItemCategory(queryClient, itemId, category);
      removeAttentionItem(queryClient, itemId);
      queryClient.setQueryData(
        collectionQueries.detail(itemId).queryKey,
        (item) => (item === undefined ? item : { ...item, category }),
      );
      invalidateImportLists(queryClient);
      return queryClient.invalidateQueries({ queryKey: collectionQueries.all });
    },
  });
}

/**
 * S-9 재분류 요청. 받아들이면 상세를 재분류 중으로 바꿔 끝날 때까지 5초마다 다시 받게 하고(`detail` 의 `refetchInterval`),
 * 응답의 한도로 I-4 캐시의 남은 횟수를 고친다. 가져오기 카드도 "카테고리 분류 중"이 되므로 가져오기 조회를 다시 받는다.
 * 409(재분류할 수 없음) · 429(한도 소진)는 화면이 옛 상태를 보고 있다는 뜻이다 — 상세 · 한도를 다시 받아 맞춘다(spec 6절 에러 3).
 * 403 동의는 부르는 쪽이 내 정보를 다시 받고 안내 창을 띄운다.
 * 메모와 같은 줄(`scope`)에 서서, 메모를 고치고 바로 누르면 메모 저장이 끝난 뒤에 보낸다 — 먼저 가면 고치기 전 메모로 분류된다
 * 줄은 순서만 지킨다 — 앞 메모 저장이 실패해도 재분류는 나가 서버에 남은 메모로 분류한다(메모 실패는 메모 칸이 토스트로 알린다)
 */
export function useReclassifyItem(itemId: number) {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: itemMutationKeys.reclassify(itemId),
    scope: { id: itemMutationKeys.updateMemo(itemId).join('-') },
    mutationFn: () => reclassifyItem(itemId),
    onSuccess: async ({ reclassify, reclassifyLimit }) => {
      // 받기 전에 나간 상세 조회가 늦게 와 재분류 중을 옛 상태로 덮지 않게 먼저 거둔다
      await queryClient.cancelQueries({
        queryKey: collectionQueries.detail(itemId).queryKey,
      });
      queryClient.setQueryData(
        collectionQueries.detail(itemId).queryKey,
        (item) =>
          item === undefined
            ? item
            : { ...item, reclassify, reclassifyResult: null },
      );
      setItemLimit(queryClient, 'reclassify', reclassifyLimit);
      invalidateImportLists(queryClient);
    },
    onError: () => {
      void queryClient.invalidateQueries({
        queryKey: collectionQueries.detail(itemId).queryKey,
      });
      invalidateItemLimits(queryClient);
    },
  });
}

/**
 * S-14 정리하지 못한 것 모두 다시 정리. 받아들이면 카드들이 "정리 중"으로 바뀔 때까지 기다려 끝낸다.
 * 실패(429 한도 소진 등)는 화면이 옛 상태를 보고 있다는 뜻이라 한도와 목록을 다시 받는다. 403 동의는 부르는 쪽이 안내 창을 띄운다
 */
export function useRetryAllItems() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: [...collectionQueries.all, 'retry-all'],
    mutationFn: () => retryAllItems(),
    onSuccess: ({ retryLimit }) => {
      setItemLimit(queryClient, 'retry', retryLimit);
      void queryClient.invalidateQueries({
        queryKey: collectionQueries.summary().queryKey,
      });
      void queryClient.invalidateQueries({ queryKey: collectionKeys.details });
      return queryClient.invalidateQueries({
        queryKey: collectionKeys.attentions,
      });
    },
    onError: () => {
      invalidateItemLimits(queryClient);
      void queryClient.invalidateQueries({
        queryKey: collectionKeys.attentions,
      });
    },
  });
}

/**
 * S-11 조회 기록. 상세에 들어올 때 한 번만 부른다 — S-3 을 다시 받을 때는 부르지 않는다.
 * 사용자가 한 일이 아니라 기록이라 실패해도 화면에 알리지 않는다 (C-25)
 */
export function useRecordItemView(itemId: number) {
  return useSingleFlightMutation({
    mutationKey: itemMutationKeys.recordView(itemId),
    mutationFn: (request: ViewItemRequest) => recordItemView(itemId, request),
  });
}

const openOriginalMutationKey = (itemId: number) =>
  [...collectionQueries.all, 'original', itemId] as const;

export function useOpenCollectionOriginal(itemId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: openOriginalMutationKey(itemId),
    // 같은 저장물의 원문 열기는 차례로 보낸다 — 값은 `collection-original-<id>`
    scope: { id: openOriginalMutationKey(itemId).join('-') },
    mutationFn: () => openItem(itemId, { entryPath: 'DETAIL' }),
    onSuccess: () => syncOpenedCollectionItem(queryClient, itemId),
  });
}

/**
 * S-10 저장물 삭제. 지우면 컬렉션 세 목록 · 현황, 가져오기 정리 상태 목록에서 바로 빼고(가져오기 탭 개수는 다시 받는다),
 * 채팅은 다시 받아 이전 답변의 관련 저장물을 "삭제된 정보예요."로 보인다 (COMMON-02, 스펙 S-10).
 * 상세 캐시는 지금 화면이 쓰고 있어 지우지 않고 낡음으로만 둔다 — 다시 들어오면 새로 받아 404 로 빠진다.
 * 앞 화면으로 돌아가기는 부르는 쪽 `mutate(_, { onSuccess })`, 알림은 `CollectionReturnToast` (C-24)
 */
export function useDeleteItem(itemId: number) {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: deleteMutationKey(itemId),
    mutationFn: () => deleteItem(itemId),
    onSuccess: () => syncDeletedItem(queryClient, itemId),
  });
}
