import { bookmarkItemResponseSchema } from '@/features/collection/api/bookmark-item.schema';
import {
  chooseItemCategorySchema,
  type ChooseItemCategoryResult,
} from '@/features/collection/api/choose-item-category.schema';
import { deleteItemResponseSchema } from '@/features/collection/api/delete-item.schema';
import {
  type CategoryList,
  getCategoriesSchema,
} from '@/features/collection/api/get-categories.schema';
import {
  getItemInsightSchema,
  type ItemInsight,
} from '@/features/collection/api/get-item-insight.schema';
import {
  getItemStatusesSchema,
  type ItemStatuses,
} from '@/features/collection/api/get-item-statuses.schema';
import {
  retryAllItemsSchema,
  type RetryAllItemsResult,
} from '@/features/collection/api/retry-all-items.schema';
import {
  updateItemMemoSchema,
  type UpdateItemMemoResult,
} from '@/features/collection/api/update-item-memo.schema';
import {
  type ViewItemRequest,
  viewItemResponseSchema,
} from '@/features/collection/api/view-item.schema';
import { api } from '@/lib/api/client';
import type { CategoryCode } from '@/lib/api/collection-item.schema';
import {
  type AttentionGroup,
  type AttentionPage,
  getAttentionItemsSchema,
} from '@/lib/api/get-attention-items.schema';
import {
  getItemSummarySchema,
  type ItemSummary,
} from '@/lib/api/get-item-summary.schema';
import { getItemSchema, type ItemDetail } from '@/lib/api/get-item.schema';
import {
  getItemsSchema,
  type ItemFilter,
  type ItemPage,
  type ListConditions,
} from '@/lib/api/get-items.schema';

// 컬렉션이 부르는 서버 API — 주소를 정하고 부른 뒤 응답 스키마로 검사한 값을 돌려준다.
// 캐시는 쿼리 훅(collection-queries.ts)이, 판단 · 계산은 utils.ts 가 한다.

// 서버 `be/api-collection.md` S-1 ~ S-15. S-4 원문 열기는 채팅과 같이 쓰는 `@/lib/api/open-item` 에 있다
export const COLLECTION_API = {
  summary: '/items/summary',
  insight: '/items/insight',
  items: '/items',
  statuses: '/items/status',
  attention: '/items/attention',
  retryAll: '/items/retry-all',
  item: (itemId: number) => `/items/${itemId}`,
  bookmark: (itemId: number) => `/items/${itemId}/bookmark`,
  memo: (itemId: number) => `/items/${itemId}/memo`,
  category: (itemId: number) => `/items/${itemId}/category`,
  view: (itemId: number) => `/items/${itemId}/view`,
  categories: '/categories',
} as const;

/** 목록을 한 번에 받을 수 — 서버 기본값과 같다 (1~50) */
export const COLLECTION_PAGE_SIZE = 20;

/** 정리가 끝나지 않은 것(정리 중 · 카테고리 없는 정리 실패)도 개수와 목록에 넣는다 (INSIGHT-01). 보내지 않으면 서버가 뺀다 */
const INCLUDE_UNFINISHED = { includeUnfinished: true };

/** S-1 현황 카드 */
export function getItemSummary(signal: AbortSignal): Promise<ItemSummary> {
  return api.get(COLLECTION_API.summary, getItemSummarySchema, {
    query: INCLUDE_UNFINISHED,
    signal,
  });
}

/** S-15 인사이트 한 줄. 최근 30일 동안 3개 이상 담은 카테고리가 없으면 null */
export async function getItemInsight(
  signal: AbortSignal,
): Promise<ItemInsight | null> {
  const { insight } = await api.get(
    COLLECTION_API.insight,
    getItemInsightSchema,
    { signal },
  );
  return insight;
}

interface GetItemsParams {
  filter: ItemFilter;
  conditions: ListConditions;
  /** S-2 의 `cursor`. 첫 쪽은 null — 받은 `nextCursor` 를 해석하지 않고 그대로 돌려보낸다 */
  cursor: string | null;
  signal: AbortSignal;
}

/** S-2 목록 한 쪽 */
export function getItems({
  filter,
  conditions,
  cursor,
  signal,
}: GetItemsParams): Promise<ItemPage> {
  return api.get(COLLECTION_API.items, getItemsSchema, {
    query: {
      filter,
      ...conditions,
      ...INCLUDE_UNFINISHED,
      cursor,
      size: COLLECTION_PAGE_SIZE,
    },
    signal,
  });
}

interface GetAttentionItemsParams {
  group: AttentionGroup;
  cursor: string | null;
  signal: AbortSignal;
  /** 이번에 한 번에 담은 것만 볼 때의 담기 번호. 모두 보면 null */
  batchId: number | null;
}

/** S-13 확인이 필요한 정보 한 쪽 */
export function getAttentionItems({
  group,
  batchId,
  cursor,
  signal,
}: GetAttentionItemsParams): Promise<AttentionPage> {
  return api.get(COLLECTION_API.attention, getAttentionItemsSchema, {
    query: {
      group,
      batchId: batchId ?? undefined,
      cursor,
      size: COLLECTION_PAGE_SIZE,
    },
    signal,
  });
}

/** S-14 정리하지 못한 것 모두 다시 정리 (202) */
export function retryAllItems(): Promise<RetryAllItemsResult> {
  return api.post(COLLECTION_API.retryAll, retryAllItemsSchema);
}

/** S-3 저장물 상세 */
export function getItem(
  itemId: number,
  signal: AbortSignal,
): Promise<ItemDetail> {
  return api.get(COLLECTION_API.item(itemId), getItemSchema, { signal });
}

/** S-12 정리 상태 확인. 스펙은 ID 를 쉼표로 잇는다 (예: 41,42,43) */
export function getItemStatuses(
  itemIds: readonly number[],
  signal: AbortSignal,
): Promise<ItemStatuses> {
  return api.get(COLLECTION_API.statuses, getItemStatusesSchema, {
    query: { ids: itemIds.join(',') },
    signal,
  });
}

/** S-8 고를 수 있는 카테고리 */
export function getCategories(signal: AbortSignal): Promise<CategoryList> {
  return api.get(COLLECTION_API.categories, getCategoriesSchema, { signal });
}

/** S-5 북마크 켜기(POST) · 끄기(DELETE) (204) */
export function setItemBookmark(
  itemId: number,
  bookmarked: boolean,
): Promise<null> {
  return bookmarked
    ? api.post(COLLECTION_API.bookmark(itemId), bookmarkItemResponseSchema)
    : api.delete(COLLECTION_API.bookmark(itemId), bookmarkItemResponseSchema);
}

/** S-6 메모 쓰기 · 고치기 · 지우기 */
export function updateItemMemo(
  itemId: number,
  memo: string | null,
): Promise<UpdateItemMemoResult> {
  return api.post(COLLECTION_API.memo(itemId), updateItemMemoSchema, {
    body: { memo },
  });
}

/** S-7 카테고리 직접 고르기 */
export function chooseItemCategory(
  itemId: number,
  category: CategoryCode,
): Promise<ChooseItemCategoryResult> {
  return api.post(COLLECTION_API.category(itemId), chooseItemCategorySchema, {
    body: { category },
  });
}

/** S-10 저장물 삭제 (204) */
export function deleteItem(itemId: number): Promise<null> {
  return api.delete(COLLECTION_API.item(itemId), deleteItemResponseSchema);
}

/** S-11 조회 기록 (204) */
export function recordItemView(
  itemId: number,
  { entryPath, messageId }: ViewItemRequest,
): Promise<null> {
  return api.post(COLLECTION_API.view(itemId), viewItemResponseSchema, {
    body: messageId === null ? { entryPath } : { entryPath, messageId },
    keepalive: true,
  });
}
