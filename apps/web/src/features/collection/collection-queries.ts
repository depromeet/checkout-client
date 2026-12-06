import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { bookmarkItemResponseSchema } from '@/features/collection/api/bookmark-item.schema';
import { chooseItemCategorySchema } from '@/features/collection/api/choose-item-category.schema';
import type {
  CategoryCode,
  ItemCard,
} from '@/features/collection/api/collection-item.schema';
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
  type ItemPage,
} from '@/features/collection/api/get-items.schema';
import { updateItemMemoSchema } from '@/features/collection/api/update-item-memo.schema';
import {
  type ViewEntryPath,
  viewItemResponseSchema,
} from '@/features/collection/api/view-item.schema';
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
  /** 북마크 뮤테이션 — 같은 저장물에 남은 요청을 셀 때 쓴다 */
  bookmark: (itemId: number) => ['collection', 'bookmark', itemId] as const,
};

/** S-2 의 `cursor`. 첫 쪽은 null */
type ItemPageParam = string | null;
const FIRST_PAGE: ItemPageParam = null;

type ItemListData = InfiniteData<ItemPage, ItemPageParam>;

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
// 북마크는 응답을 기다리지 않고 캐시를 먼저 바꾼다 (S-5 · PRD 4-3: 실패하면 바꾸기 전 상태로)

function updateCard<T extends Pick<ItemCard, 'itemId'>>(
  cards: T[],
  itemId: number,
  update: (card: T) => T,
) {
  return cards.map((card) => (card.itemId === itemId ? update(card) : card));
}

/** 캐시에 보이는 이 저장물의 북마크 상태. 어디에도 없으면 null */
function cachedBookmarked(queryClient: QueryClient, itemId: number) {
  const detail = queryClient.getQueryData<ItemDetail>(
    collectionKeys.detail(itemId),
  );
  if (detail !== undefined) return detail.bookmarked;
  const summary = queryClient.getQueryData<ItemSummary>(
    collectionKeys.summary(),
  );
  const lists = queryClient
    .getQueriesData<ItemListData>({ queryKey: collectionKeys.lists() })
    .flatMap(([, data]) =>
      data === undefined ? [] : data.pages.flatMap((page) => page.items),
    );
  const cards = [...(summary === undefined ? [] : summary.recent), ...lists];
  const card = cards.find((item) => item.itemId === itemId);
  return card === undefined ? null : card.bookmarked;
}

/** 카드와 상세가 같이 가진 값 중 저장으로 바뀌는 것 */
type ItemPatch = Partial<Pick<ItemCard, 'bookmarked' | 'memo'>>;

/** 이 저장물이 보이는 모든 캐시(상세 · 최근 저장한 정보 · 세 목록)를 같은 값으로 고친다 */
function patchItem(queryClient: QueryClient, itemId: number, patch: ItemPatch) {
  const withPatch = <T extends ItemCard | ItemDetail>(item: T): T => ({
    ...item,
    ...patch,
  });

  queryClient.setQueryData<ItemDetail>(collectionKeys.detail(itemId), (item) =>
    item === undefined ? item : withPatch(item),
  );
  queryClient.setQueryData<ItemSummary>(collectionKeys.summary(), (summary) =>
    summary === undefined
      ? summary
      : { ...summary, recent: updateCard(summary.recent, itemId, withPatch) },
  );
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionKeys.lists() },
    (data) =>
      data === undefined
        ? data
        : {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: updateCard(page.items, itemId, withPatch),
            })),
          },
  );
}

/**
 * 이 저장물의 북마크를 `bookmarked` 로 바꾸고 북마크 개수를 맞춘다.
 * 캐시가 이미 그 상태면 아무것도 하지 않는다 — 되돌리기에도 같은 함수를 써서,
 * 연달아 누른 뒤 앞 요청만 실패해도 개수가 두 번 움직이지 않는다
 */
function setBookmarked(
  queryClient: QueryClient,
  itemId: number,
  bookmarked: boolean,
) {
  if (cachedBookmarked(queryClient, itemId) === bookmarked) return;
  const delta = bookmarked ? 1 : -1;

  patchItem(queryClient, itemId, { bookmarked });
  queryClient.setQueryData<ItemSummary>(collectionKeys.summary(), (summary) =>
    summary === undefined
      ? summary
      : {
          ...summary,
          bookmarked: { count: summary.bookmarked.count + delta },
        },
  );
  // 이 필터의 전체 개수는 첫 쪽에만 있다 (S-2)
  queryClient.setQueryData<ItemListData>(
    collectionKeys.list('BOOKMARKED'),
    (data) => {
      if (data === undefined) return data;
      const [first, ...rest] = data.pages;
      if (first === undefined || first.count === null) return data;
      return {
        ...data,
        pages: [{ ...first, count: first.count + delta }, ...rest],
      };
    },
  );
}

/** 북마크 목록에서 카드를 뺀다. 개수는 누를 때 `setBookmarked` 가 이미 줄였다 */
function removeFromBookmarkedList(queryClient: QueryClient, itemId: number) {
  queryClient.setQueryData<ItemListData>(
    collectionKeys.list('BOOKMARKED'),
    (data) =>
      data === undefined
        ? data
        : {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.filter((card) => card.itemId !== itemId),
            })),
          },
  );
}

/**
 * 저장물마다 서버가 마지막으로 확인해 준 북마크 상태. 연달아 누르는 동안만 두고, 마지막 요청이 끝나면 지운다.
 * 처음 누르기 직전 캐시 값으로 시작해 요청이 성공할 때마다 바꾼다 — 앞 요청이 성공했으면
 * 실패한 뒤 되돌릴 곳은 "누르기 직전"이 아니라 이 값이다. QueryClient 마다 따로 둔다(테스트끼리 섞이지 않게)
 */
const confirmedBookmarks = new WeakMap<
  QueryClient,
  Map<number, boolean | null>
>();

function confirmedBookmarksOf(queryClient: QueryClient) {
  const existing = confirmedBookmarks.get(queryClient);
  if (existing !== undefined) return existing;
  const created = new Map<number, boolean | null>();
  confirmedBookmarks.set(queryClient, created);
  return created;
}

// ── 저장 ─────────────────────────────────────────────

/**
 * S-5 북마크 켜기(`true`) · 끄기(`false`). 누르는 순간 화면이 바뀌고, 실패하면 되돌린다.
 * 연달아 눌렀으면 같은 저장물의 마지막 요청이 실패할 때만 서버가 마지막으로 확인해 준 상태로 되돌린다 —
 * 앞 요청이 실패해도 뒤 요청이 남아 있으면 그 결과가 최종 상태다.
 * 실패 토스트("북마크하지 못했어요." / "북마크를 해제하지 못했어요.")는 화면이 `onError` 로 띄운다.
 *
 * 같은 저장물의 요청은 `scope` 로 줄을 세운다 — 앞 요청의 응답을 받은 뒤 보낸다(S-5).
 * `onMutate` 는 줄과 상관없이 바로 돌아서 연달아 눌러도 화면은 바로 바뀐다.
 *
 * 북마크 목록은 응답을 받은 뒤 고친다 — 끄면 그 카드를 바로 빼고(디자인 · 서버 논의 12/7),
 * 켜면 어디에 끼울지 웹이 알 수 없어 다시 받는다
 */
export function useToggleBookmark(itemId: number) {
  const queryClient = useQueryClient();
  const confirmed = confirmedBookmarksOf(queryClient);
  /** 지금 끝나는 요청 말고 같은 저장물에 남은 북마크 요청이 없나 */
  const isLastRequest = () =>
    queryClient.isMutating({ mutationKey: collectionKeys.bookmark(itemId) }) ===
    1;
  return useMutation({
    mutationKey: collectionKeys.bookmark(itemId),
    scope: { id: `collection-bookmark-${itemId}` },
    mutationFn: (bookmarked: boolean) =>
      bookmarked
        ? api.post(COLLECTION_API.bookmark(itemId), bookmarkItemResponseSchema)
        : api.delete(
            COLLECTION_API.bookmark(itemId),
            bookmarkItemResponseSchema,
          ),
    onMutate: async (bookmarked) => {
      // 연달아 누르기의 첫 요청이면 바꾸기 전 값을 서버 상태로 둔다 (await 앞에서 — 뒤 요청보다 먼저)
      if (!confirmed.has(itemId))
        confirmed.set(itemId, cachedBookmarked(queryClient, itemId));
      // 받는 중인 조회가 끝나며 바꾼 값을 덮지 않게 먼저 멈춘다
      await Promise.all([
        queryClient.cancelQueries({ queryKey: collectionKeys.detail(itemId) }),
        queryClient.cancelQueries({ queryKey: collectionKeys.summary() }),
        queryClient.cancelQueries({ queryKey: collectionKeys.lists() }),
      ]);
      setBookmarked(queryClient, itemId, bookmarked);
    },
    onSuccess: (_data, bookmarked) => {
      confirmed.set(itemId, bookmarked);
      if (bookmarked) {
        void queryClient.invalidateQueries({
          queryKey: collectionKeys.list('BOOKMARKED'),
        });
        return;
      }
      // 응답을 기다리는 사이 다시 켰으면 빼지 않는다 — 뒤 요청이 켜진 상태로 끝난다
      if (cachedBookmarked(queryClient, itemId) === false) {
        removeFromBookmarkedList(queryClient, itemId);
      }
    },
    onError: () => {
      if (!isLastRequest()) return;
      const serverValue = confirmed.get(itemId);
      // 어느 캐시에도 없던 저장물이라 되돌릴 값을 모르면 서버에서 다시 받는다
      if (serverValue === undefined || serverValue === null) {
        void queryClient.invalidateQueries({ queryKey: collectionKeys.all });
        return;
      }
      setBookmarked(queryClient, itemId, serverValue);
    },
    onSettled: () => {
      if (isLastRequest()) confirmed.delete(itemId);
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
