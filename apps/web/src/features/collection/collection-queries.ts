import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { getCategoriesSchema } from '@/features/collection/api/get-categories.schema';
import { getItemSummarySchema } from '@/features/collection/api/get-item-summary.schema';
import { getItemSchema } from '@/features/collection/api/get-item.schema';
import {
  getItemsSchema,
  type ItemFilter,
} from '@/features/collection/api/get-items.schema';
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
