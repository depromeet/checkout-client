import {
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { bookmarkItemResponseSchema } from '@/features/collection/api/bookmark-item.schema';
import { chooseItemCategorySchema } from '@/features/collection/api/choose-item-category.schema';
import type { CategoryCode } from '@/features/collection/api/collection-item.schema';
import { getCategoriesSchema } from '@/features/collection/api/get-categories.schema';
import {
  getItemSummarySchema,
  type ItemSummary,
} from '@/features/collection/api/get-item-summary.schema';
import {
  getItemSchema,
  type ItemDetail,
} from '@/features/collection/api/get-item.schema';
import {
  getItemsSchema,
  type ItemFilter,
} from '@/features/collection/api/get-items.schema';
import { updateItemMemoSchema } from '@/features/collection/api/update-item-memo.schema';
import {
  type ViewEntryPath,
  viewItemResponseSchema,
} from '@/features/collection/api/view-item.schema';
import {
  type BookmarkEvent,
  type BookmarkQueue,
  type ItemListData,
  type ItemPatch,
  bookmarkCountDelta,
  findBookmarked,
  nextBookmarkQueue,
  patchDetail,
  patchListItem,
  patchSummaryItem,
  removeListItem,
  shiftListCount,
  shiftSummaryBookmarkCount,
} from '@/features/collection/utils';
import { api } from '@/lib/api/client';

// 서버 `be/api-collection.md` S-1 ~ S-11 (S-9 재분류는 가져오기와 걸쳐 있어 뺀다)
export const COLLECTION_API = {
  summary: '/items/summary',
  items: '/items',
  item: (itemId: number) => `/items/${itemId}`,
  open: (itemId: number) => `/items/${itemId}/open`,
  bookmark: (itemId: number) => `/items/${itemId}/bookmark`,
  memo: (itemId: number) => `/items/${itemId}/memo`,
  category: (itemId: number) => `/items/${itemId}/category`,
  view: (itemId: number) => `/items/${itemId}/view`,
  categories: '/categories',
} as const;

/** 목록을 한 번에 받을 수 — 서버 기본값과 같다 (1~50) */
export const COLLECTION_PAGE_SIZE = 20;

// 목록(`items`)과 상세(`item`)는 앞부분을 다르게 둔다 — 목록만 무효화할 때 상세까지 지우지 않게
export const collectionKeys = {
  all: ['collection'] as const,
  summary: () => ['collection', 'summary'] as const,
  lists: () => ['collection', 'items'] as const,
  list: (filter: ItemFilter) => ['collection', 'items', filter] as const,
  details: () => ['collection', 'item'] as const,
  detail: (itemId: number) => ['collection', 'item', itemId] as const,
  categories: () => ['collection', 'categories'] as const,
};

/** S-2 의 `cursor`. 첫 쪽은 null */
type ItemPageParam = string | null;
const FIRST_PAGE: ItemPageParam = null;

// ── 조회 ─────────────────────────────────────────────

/** S-1 현황 카드 — 미확인 · 전체 · 북마크 개수와 최근 저장한 정보 */
export function useItemSummary() {
  return useQuery({
    queryKey: collectionKeys.summary(),
    queryFn: ({ signal }) =>
      api.get(COLLECTION_API.summary, getItemSummarySchema, { signal }),
  });
}

/**
 * S-2 목록. 최근 저장순, `fetchNextPage` 가 다음 쪽을 받는다.
 * 이 필터의 전체 개수(`count`)는 첫 쪽에만 온다 — 화면은 `data.pages[0].count` 를 쓴다
 */
export function useCollectionItems(filter: ItemFilter) {
  return useInfiniteQuery({
    queryKey: collectionKeys.list(filter),
    queryFn: ({ pageParam, signal }) =>
      api.get(COLLECTION_API.items, getItemsSchema, {
        query: { filter, cursor: pageParam, size: COLLECTION_PAGE_SIZE },
        signal,
      }),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (page) => page.nextCursor,
  });
}

/**
 * S-3 저장물 상세. 조회 기록은 남기지 않아 몇 번을 불러도 된다 — 조회 기록은 S-11 로 따로 보낸다.
 * 없는 · 지운 · 다른 회원의 저장물이면 404 `ITEM_NOT_FOUND` (영구 실패라 재시도하지 않는다)
 */
export function useItemDetail(itemId: number) {
  return useQuery({
    queryKey: collectionKeys.detail(itemId),
    queryFn: ({ signal }) =>
      api.get(COLLECTION_API.item(itemId), getItemSchema, { signal }),
  });
}

/** S-8 고를 수 있는 카테고리. 서버가 고정 8개를 주므로 한 번 받으면 다시 받지 않는다 */
export function useCategories() {
  return useQuery({
    queryKey: collectionKeys.categories(),
    queryFn: ({ signal }) =>
      api.get(COLLECTION_API.categories, getCategoriesSchema, { signal }),
    staleTime: Infinity,
  });
}

// ── 캐시 고치기 ───────────────────────────────────────
// 무엇으로 바꿀지는 `utils.ts` 의 순수 함수가 정하고, 여기서는 캐시에 잇기만 한다 (C-44)

function cachedBookmarked(queryClient: QueryClient, itemId: number) {
  return findBookmarked(
    itemId,
    queryClient.getQueryData<ItemDetail>(collectionKeys.detail(itemId)),
    queryClient.getQueryData<ItemSummary>(collectionKeys.summary()),
    queryClient
      .getQueriesData<ItemListData>({ queryKey: collectionKeys.lists() })
      .flatMap(([, data]) => (data === undefined ? [] : [data])),
  );
}

/** 이 저장물이 보이는 모든 캐시(상세 · 최근 저장한 정보 · 세 목록)를 같은 값으로 고친다 */
function patchItem(queryClient: QueryClient, itemId: number, patch: ItemPatch) {
  queryClient.setQueryData<ItemDetail>(collectionKeys.detail(itemId), (item) =>
    item === undefined ? item : patchDetail(item, patch),
  );
  queryClient.setQueryData<ItemSummary>(collectionKeys.summary(), (summary) =>
    summary === undefined ? summary : patchSummaryItem(summary, itemId, patch),
  );
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionKeys.lists() },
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
  queryClient.setQueryData<ItemSummary>(collectionKeys.summary(), (summary) =>
    summary === undefined ? summary : shiftSummaryBookmarkCount(summary, delta),
  );
  queryClient.setQueryData<ItemListData>(
    collectionKeys.list('BOOKMARKED'),
    (data) => (data === undefined ? data : shiftListCount(data, delta)),
  );
}

/** 저장물마다 북마크 요청 줄 (`nextBookmarkQueue`). QueryClient 마다 따로 둔다 */
const bookmarkQueues = new WeakMap<QueryClient, Map<number, BookmarkQueue>>();

function bookmarkQueuesOf(queryClient: QueryClient) {
  const existing = bookmarkQueues.get(queryClient);
  if (existing !== undefined) return existing;
  const created = new Map<number, BookmarkQueue>();
  bookmarkQueues.set(queryClient, created);
  return created;
}

// ── 저장 ─────────────────────────────────────────────

/**
 * S-5 북마크 켜기(`true`) · 끄기(`false`). 누르는 순간 화면이 바뀌고, 실패하면 되돌린다.
 * 연달아 눌렀을 때 언제 무엇으로 되돌릴지는 `nextBookmarkQueue` 가 정한다.
 * 실패 토스트("북마크하지 못했어요." / "북마크를 해제하지 못했어요.")는 화면이 `onError` 로 띄운다.
 *
 * 북마크 목록은 응답을 받은 뒤 고친다 — 끄면 그 카드를 바로 빼고(디자인 · 서버 논의 12/7),
 * 켜면 어디에 끼울지 웹이 알 수 없어 다시 받는다
 */
export function useToggleBookmark(itemId: number) {
  const queryClient = useQueryClient();
  const queues = bookmarkQueuesOf(queryClient);

  /** 줄에 사건을 넣고 캐시에 할 일을 돌려준다 */
  const dispatch = (event: BookmarkEvent) => {
    const { queue, action } = nextBookmarkQueue(queues.get(itemId), event);
    if (queue === undefined) queues.delete(itemId);
    else queues.set(itemId, queue);
    return action;
  };

  return useMutation({
    // 같은 저장물의 요청은 앞 요청의 응답을 받은 뒤 보낸다(S-5).
    // `nextBookmarkQueue` 는 결과가 누른 순서대로 온다는 이 전제에 기댄다 — 지우면 되돌리기가 틀린다 (C-44)
    scope: { id: `collection-bookmark-${itemId}` },
    mutationFn: (bookmarked: boolean) =>
      bookmarked
        ? api.post(COLLECTION_API.bookmark(itemId), bookmarkItemResponseSchema)
        : api.delete(
            COLLECTION_API.bookmark(itemId),
            bookmarkItemResponseSchema,
          ),
    // `onMutate` 는 줄과 상관없이 바로 돈다 — 연달아 눌러도 화면은 바로 바뀐다
    onMutate: async (bookmarked) => {
      // 줄에 넣는 것은 await 앞에서 — 뒤 요청보다 먼저
      dispatch({
        type: 'press',
        current: cachedBookmarked(queryClient, itemId),
      });
      // 받는 중인 조회가 끝나며 바꾼 값을 덮지 않게 먼저 멈춘다
      await Promise.all([
        queryClient.cancelQueries({ queryKey: collectionKeys.detail(itemId) }),
        queryClient.cancelQueries({ queryKey: collectionKeys.summary() }),
        queryClient.cancelQueries({ queryKey: collectionKeys.lists() }),
      ]);
      setBookmarked(queryClient, itemId, bookmarked);
    },
    onSuccess: (_data, bookmarked) => {
      dispatch({ type: 'success', bookmarked });
      if (bookmarked) {
        void queryClient.invalidateQueries({
          queryKey: collectionKeys.list('BOOKMARKED'),
        });
        return;
      }
      // 응답을 기다리는 사이 다시 켰으면 빼지 않는다 — 뒤 요청이 켜진 상태로 끝난다
      if (cachedBookmarked(queryClient, itemId) === false) {
        queryClient.setQueryData<ItemListData>(
          collectionKeys.list('BOOKMARKED'),
          (data) => (data === undefined ? data : removeListItem(data, itemId)),
        );
      }
    },
    onError: () => {
      const action = dispatch({ type: 'failure' });
      if (action.type === 'revert') {
        setBookmarked(queryClient, itemId, action.bookmarked);
      } else if (action.type === 'refetch') {
        void queryClient.invalidateQueries({ queryKey: collectionKeys.all });
      }
    },
  });
}

/**
 * S-6 메모 쓰기 · 고치기 · 지우기. `null` · 빈 문자열 · 공백만이면 지운다.
 * 지운 뒤 실행 취소는 지우기 전 메모로 다시 부른다 (INSIGHT-05).
 * 캐시는 응답의 메모로 고친다 — 서버가 앞뒤 공백을 빼고, 지웠으면 null 로 돌려준다.
 * 실패(`ITEM_MEMO_TOO_LONG` · `ITEM_MEMO_NOT_EDITABLE` 등)는 화면이 `onError` 로 알린다
 */
export function useUpdateItemMemo(itemId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memo: string | null) =>
      api.post(COLLECTION_API.memo(itemId), updateItemMemoSchema, {
        body: { memo },
      }),
    onSuccess: ({ memo }) => {
      patchItem(queryClient, itemId, { memo });
    },
  });
}

/**
 * S-7 카테고리 직접 고르기. 카드에는 카테고리가 없어 상세만 고친다.
 * 고르면 서버가 재분류 버튼 · 결과도 바꾸므로(S-7) 상세를 다시 받는다.
 * 실패(`ITEM_CATEGORY_NOT_EDITABLE` 등)는 화면이 `onError` 로 알린다
 */
export function useChooseItemCategory(itemId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (category: CategoryCode) =>
      api.post(COLLECTION_API.category(itemId), chooseItemCategorySchema, {
        body: { category },
      }),
    onSuccess: ({ category }) => {
      queryClient.setQueryData<ItemDetail>(
        collectionKeys.detail(itemId),
        (item) => (item === undefined ? item : { ...item, category }),
      );
      return queryClient.invalidateQueries({
        queryKey: collectionKeys.detail(itemId),
      });
    },
  });
}

/**
 * S-11 조회 기록. 상세에 들어올 때 한 번만 부른다 — S-3 을 다시 받을 때는 부르지 않는다.
 * 사용자가 한 일이 아니라 기록이라 실패해도 화면에 알리지 않는다 (C-25)
 */
export function useRecordItemView(itemId: number) {
  return useMutation({
    mutationFn: (entryPath: ViewEntryPath) =>
      api.post(COLLECTION_API.view(itemId), viewItemResponseSchema, {
        body: { entryPath },
      }),
  });
}
