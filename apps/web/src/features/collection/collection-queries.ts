import {
  infiniteQueryOptions,
  type QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { chatQueries } from '@/features/chat/chat-queries';
import type { CategoryCode } from '@/features/collection/api/collection-item.schema';
import type { ItemFilter } from '@/features/collection/api/get-items.schema';
import type { ViewEntryPath } from '@/features/collection/api/view-item.schema';
import {
  chooseItemCategory,
  deleteItem,
  getCategories,
  getItem,
  getItems,
  getItemSummary,
  recordItemView,
  setItemBookmark,
  updateItemMemo,
} from '@/features/collection/collection-api';
import {
  type BookmarkAction,
  type BookmarkPress,
  type BookmarkRequest,
  type ItemListData,
  type ItemPatch,
  bookmarkCountDelta,
  findBookmarked,
  isDetailInProgress,
  isFirstBookmarkPress,
  nextBookmarkAction,
  patchDetail,
  patchListItem,
  patchSummaryItem,
  removeListItem,
  removeListItemAndCount,
  removeSummaryItem,
  shiftListCount,
  shiftSummaryBookmarkCount,
} from '@/features/collection/utils';
import {
  importQueries,
  removeImportCards,
} from '@/features/import/import-queries';
import { openItem } from '@/lib/api/open-item';
import { useSingleFlightMutation } from '@/lib/query/useSingleFlightMutation';

// 컬렉션 조회 팩토리와 뮤테이션 훅 — 서버 호출은 collection-api.ts, 판단 · 캐시 계산은 utils.ts 에 있다.
// 여기는 쿼리 키 · 조회와 받은 값을 캐시에 넣는 일만 한다.
// 화면은 조회 팩토리를 `useSuspenseQuery` · `useSuspenseInfiniteQuery` 로 바로 부른다 (C-23 · C-26)

/** S-2 의 `cursor`. 첫 쪽은 null */
type ItemPageParam = string | null;
const FIRST_PAGE: ItemPageParam = null;
const DETAIL_POLL_INTERVAL_MS = 5_000;

const ALL_KEY = ['collection'] as const;
// 목록(`items`)과 상세(`item`)는 앞부분을 다르게 둔다 — 목록만 무효화할 때 상세까지 지우지 않게
const LISTS_KEY = [...ALL_KEY, 'items'] as const;
const DETAILS_KEY = [...ALL_KEY, 'item'] as const;

export const collectionQueries = {
  /** 컬렉션 전체 — 무효화용 */
  all: ALL_KEY,
  /** 목록 셋 모두 — 무효화 · 취소용 */
  lists: LISTS_KEY,

  /** S-1 현황 카드 — 미확인 · 전체 · 북마크 개수와 최근 저장한 정보 */
  summary: () =>
    queryOptions({
      queryKey: [...ALL_KEY, 'summary'] as const,
      queryFn: ({ signal }) => getItemSummary(signal),
    }),

  /**
   * S-2 목록. 최근 저장순, `fetchNextPage` 가 다음 쪽을 받는다.
   * 이 필터의 전체 개수(`count`)는 첫 쪽에만 온다 — 화면은 `data.pages[0].count` 를 쓴다
   */
  list: (filter: ItemFilter) =>
    infiniteQueryOptions({
      queryKey: [...LISTS_KEY, filter] as const,
      // `FIRST_PAGE` 만 보면 쪽 번호가 null 로 좁혀져, 받는 쪽 타입을 적어 둔다
      queryFn: ({
        pageParam,
        signal,
      }: {
        pageParam: ItemPageParam;
        signal: AbortSignal;
      }) => getItems({ filter, cursor: pageParam, signal }),
      initialPageParam: FIRST_PAGE,
      getNextPageParam: (page) => page.nextCursor,
    }),

  /**
   * S-3 저장물 상세. 조회 기록은 남기지 않아 몇 번을 불러도 된다 — 조회 기록은 S-11 로 따로 보낸다.
   * 없는 · 지운 · 다른 회원의 저장물이면 404 `ITEM_NOT_FOUND` (영구 실패라 재시도하지 않는다)
   */
  detail: (itemId: number) =>
    queryOptions({
      queryKey: [...DETAILS_KEY, itemId] as const,
      queryFn: ({ signal }) => getItem(itemId, signal),
      // 재분류 중 · 다시 정리 중(카테고리 있는 정리 실패)이면 끝날 때까지 5초마다 다시 받는다 (spec 6절 저장물 상세 5 · 6)
      refetchInterval: ({ state }) =>
        state.data !== undefined && isDetailInProgress(state.data)
          ? DETAIL_POLL_INTERVAL_MS
          : false,
    }),

  /** S-8 고를 수 있는 카테고리. 서버가 고정 8개를 주므로 한 번 받으면 다시 받지 않는다 */
  categories: () =>
    queryOptions({
      queryKey: [...ALL_KEY, 'categories'] as const,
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
    queryClient
      .getQueriesData<ItemListData>({ queryKey: collectionQueries.lists })
      .flatMap(([, data]) => (data === undefined ? [] : [data])),
  );
}

/** 이 저장물이 보이는 모든 캐시(상세 · 최근 저장한 정보 · 세 목록)를 같은 값으로 고친다 */
function patchItem(queryClient: QueryClient, itemId: number, patch: ItemPatch) {
  queryClient.setQueryData(collectionQueries.detail(itemId).queryKey, (item) =>
    item === undefined ? item : patchDetail(item, patch),
  );
  queryClient.setQueryData(collectionQueries.summary().queryKey, (summary) =>
    summary === undefined ? summary : patchSummaryItem(summary, itemId, patch),
  );
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionQueries.lists },
    (data) => (data === undefined ? data : patchListItem(data, itemId, patch)),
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

  patchItem(queryClient, itemId, { bookmarked });
  queryClient.setQueryData(collectionQueries.summary().queryKey, (summary) =>
    summary === undefined ? summary : shiftSummaryBookmarkCount(summary, delta),
  );
  queryClient.setQueryData(
    collectionQueries.list('BOOKMARKED').queryKey,
    (data) => (data === undefined ? data : shiftListCount(data, delta)),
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
  queryClient.setQueryData(
    collectionQueries.list('BOOKMARKED').queryKey,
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
      patchItem(queryClient, itemId, { memo });
      // 메모를 바꾸면 서버가 재분류 버튼을 바꾸고, 정리 실패 저장물은 메모로 자동 분류를 시작한다(S-6) — 상세를 다시 받아
      // 분류 중이면 5초 확인이 붙는다. 가져오기 정리 상태 카드도 메모 · 분류 상태를 보여 줘 다시 받는다
      void queryClient.invalidateQueries({ queryKey: importQueries.all });
      return queryClient.invalidateQueries({
        queryKey: collectionQueries.detail(itemId).queryKey,
      });
    },
  });
}

/**
 * S-7 카테고리 직접 고르기. 카드에는 카테고리가 없어 상세만 바로 고친다.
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
      queryClient.setQueryData(
        collectionQueries.detail(itemId).queryKey,
        (item) => (item === undefined ? item : { ...item, category }),
      );
      void queryClient.invalidateQueries({ queryKey: importQueries.all });
      return queryClient.invalidateQueries({ queryKey: collectionQueries.all });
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
    mutationFn: (entryPath: ViewEntryPath) => recordItemView(itemId, entryPath),
  });
}

/** S-4 성공 시 채팅과 상세에서 같은 컬렉션 캐시를 갱신한다. */
export async function syncOpenedCollectionItem(
  queryClient: QueryClient,
  itemId: number,
) {
  await Promise.all([
    queryClient.cancelQueries({
      queryKey: collectionQueries.detail(itemId).queryKey,
    }),
    queryClient.cancelQueries({
      queryKey: collectionQueries.summary().queryKey,
    }),
    queryClient.cancelQueries({ queryKey: collectionQueries.lists }),
  ]);
  patchItem(queryClient, itemId, { confirmed: true });
  queryClient.setQueryData(
    collectionQueries.list('UNCONFIRMED').queryKey,
    (data) =>
      data === undefined ? data : removeListItemAndCount(data, itemId),
  );
  void queryClient.invalidateQueries({
    queryKey: collectionQueries.summary().queryKey,
  });
  void queryClient.invalidateQueries({ queryKey: collectionQueries.lists });
}

const openOriginalMutationKey = (itemId: number) =>
  [...collectionQueries.all, 'original', itemId] as const;

export function useOpenCollectionOriginal(itemId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: openOriginalMutationKey(itemId),
    // 같은 저장물의 원문 열기는 차례로 보낸다 — 값은 `collection-original-<id>`
    scope: { id: openOriginalMutationKey(itemId).join('-') },
    mutationFn: () => openItem(itemId, 'DETAIL'),
    onSuccess: () => syncOpenedCollectionItem(queryClient, itemId),
  });
}

/**
 * 없어진 저장물을 컬렉션 캐시에서 뺀다 — 세 목록과 개수, 최근 저장한 정보. 현황 개수는 다시 받는다.
 * 상세 조회 404(S-3)와 삭제(S-10)가 같이 쓴다. 두 번 불러도 결과가 같다
 */
export function removeCollectionItem(queryClient: QueryClient, itemId: number) {
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionQueries.lists },
    (data) =>
      data === undefined ? data : removeListItemAndCount(data, itemId),
  );
  queryClient.setQueryData(collectionQueries.summary().queryKey, (data) =>
    data === undefined ? data : removeSummaryItem(data, itemId),
  );
  void queryClient.invalidateQueries({
    queryKey: collectionQueries.summary().queryKey,
  });
  void queryClient.invalidateQueries({ queryKey: collectionQueries.lists });
}

/**
 * S-10 저장물 삭제. 지우면 컬렉션 세 목록 · 현황, 가져오기 정리 상태 목록에서 바로 빼고(가져오기 탭 개수는 다시 받는다),
 * 채팅은 다시 받아 이전 답변의 관련 저장물을 "삭제된 정보예요."로 보인다 (COMMON-02, 스펙 S-10).
 * 상세 캐시는 지금 화면이 쓰고 있어 지우지 않고 낡음으로만 둔다 — 다시 들어오면 새로 받아 404 로 빠진다.
 * 앞 화면으로 돌아가기는 부르는 쪽 `mutate(_, { onSuccess })`, 알림은 `CollectionDeleteToast` (C-24)
 */
export function useDeleteItem(itemId: number) {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: deleteMutationKey(itemId),
    mutationFn: () => deleteItem(itemId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: collectionQueries.lists }),
        queryClient.cancelQueries({
          queryKey: collectionQueries.summary().queryKey,
        }),
      ]);
      removeCollectionItem(queryClient, itemId);
      removeImportCards(queryClient, [itemId]);
      // 가져오기 탭 개수(I-2 첫 쪽 counts)는 서버만 안다 — 카드는 바로 빼고 개수는 다시 받는다
      void queryClient.invalidateQueries({ queryKey: importQueries.all });
      void queryClient.invalidateQueries({
        queryKey: collectionQueries.detail(itemId).queryKey,
        refetchType: 'none',
      });
      void queryClient.invalidateQueries({ queryKey: chatQueries.all });
    },
  });
}
