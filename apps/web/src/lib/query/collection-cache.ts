import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import type { ItemCard } from '@/lib/api/collection-item.schema';
import type { ItemSummary } from '@/lib/api/get-item-summary.schema';
import type { ItemDetail } from '@/lib/api/get-item.schema';
import type { ItemPage } from '@/lib/api/get-items.schema';
import { collectionKeys } from '@/lib/query/item-cache-keys';

/**
 * S-2 목록 캐시 — 이어 불러오기 쪽들. 쪽 번호(`pageParams`)는 읽지 않아
 * 조회 팩토리의 키가 다는 타입(`InfiniteData<ItemPage>`)과 그대로 맞춘다
 */
export type ItemListData = InfiniteData<ItemPage>;

// ── 캐시 고치기 ───────────────────────────────────────

/** 카드와 상세가 같이 가진 값 중 저장으로 바뀌는 것 */
export type ItemPatch = Partial<
  Pick<ItemCard, 'bookmarked' | 'confirmed' | 'memo'>
>;

function patchCards<T extends ItemCard>(
  cards: T[],
  itemId: number,
  patch: ItemPatch,
) {
  return cards.map((card) =>
    card.itemId === itemId ? { ...card, ...patch } : card,
  );
}

/** 최근 저장한 정보 카드 중 이 저장물을 고친다 */
function patchSummaryItem(
  summary: ItemSummary,
  itemId: number,
  patch: ItemPatch,
): ItemSummary {
  return { ...summary, recent: patchCards(summary.recent, itemId, patch) };
}

/** 최근 저장한 정보에서 이 저장물을 뺀다. 개수는 현황을 다시 받아 맞춘다 */
export function removeSummaryItem(
  summary: ItemSummary,
  itemId: number,
): ItemSummary {
  return {
    ...summary,
    recent: summary.recent.filter((item) => item.itemId !== itemId),
  };
}

/** 목록의 모든 쪽에서 이 저장물을 고친다 */
function patchListItem(
  data: ItemListData,
  itemId: number,
  patch: ItemPatch,
): ItemListData {
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: patchCards(page.items, itemId, patch),
    })),
  };
}

/** 목록의 모든 쪽에서 이 저장물을 뺀다 */
export function removeListItem(
  data: ItemListData,
  itemId: number,
): ItemListData {
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.filter((card) => card.itemId !== itemId),
    })),
  };
}

/** 항목을 본 목록의 개수만 바로 맞춘다. 아직 받지 않은 쪽은 서버 조회로 맞춘다. */
function removeListItemAndCount(data: ItemListData, itemId: number) {
  const hasItem = data.pages.some((page) =>
    page.items.some((item) => item.itemId === itemId),
  );
  return hasItem ? shiftListCount(removeListItem(data, itemId), -1) : data;
}

/** 목록의 전체 개수를 움직인다. 개수는 첫 쪽에만 있다 (S-2) */
export function shiftListCount(
  data: ItemListData,
  delta: number,
): ItemListData {
  const [first, ...rest] = data.pages;
  if (first === undefined || first.count === null) return data;
  return {
    ...data,
    pages: [{ ...first, count: first.count + delta }, ...rest],
  };
}

/** 이 저장물이 보이는 모든 캐시(상세 · 최근 저장한 정보 · 세 목록)를 같은 값으로 고친다 */
export function patchCollectionItem(
  queryClient: QueryClient,
  itemId: number,
  patch: ItemPatch,
) {
  queryClient.setQueryData<ItemDetail>(collectionKeys.detail(itemId), (item) =>
    item === undefined ? item : { ...item, ...patch },
  );
  queryClient.setQueryData<ItemSummary>(collectionKeys.summary, (summary) =>
    summary === undefined ? summary : patchSummaryItem(summary, itemId, patch),
  );
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionKeys.lists },
    (data) => (data === undefined ? data : patchListItem(data, itemId, patch)),
  );
}

/** S-4 성공 시 채팅과 상세에서 같은 컬렉션 캐시를 갱신한다. */
export async function syncOpenedCollectionItem(
  queryClient: QueryClient,
  itemId: number,
) {
  await Promise.all([
    queryClient.cancelQueries({
      queryKey: collectionKeys.detail(itemId),
    }),
    queryClient.cancelQueries({
      queryKey: collectionKeys.summary,
    }),
    queryClient.cancelQueries({ queryKey: collectionKeys.lists }),
  ]);
  patchCollectionItem(queryClient, itemId, { confirmed: true });
  queryClient.setQueryData<ItemListData>(
    collectionKeys.list('UNCONFIRMED'),
    (data) =>
      data === undefined ? data : removeListItemAndCount(data, itemId),
  );
  void queryClient.invalidateQueries({
    queryKey: collectionKeys.summary,
  });
  void queryClient.invalidateQueries({ queryKey: collectionKeys.lists });
}

/**
 * 없어진 저장물을 컬렉션 캐시에서 뺀다 — 세 목록과 개수, 최근 저장한 정보. 현황 개수는 다시 받는다.
 * 상세 조회 404(S-3)와 삭제(S-10)가 같이 쓴다. 두 번 불러도 결과가 같다
 */
export function removeCollectionItem(queryClient: QueryClient, itemId: number) {
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionKeys.lists },
    (data) =>
      data === undefined ? data : removeListItemAndCount(data, itemId),
  );
  queryClient.setQueryData<ItemSummary>(collectionKeys.summary, (data) =>
    data === undefined ? data : removeSummaryItem(data, itemId),
  );
  void queryClient.invalidateQueries({
    queryKey: collectionKeys.summary,
  });
  void queryClient.invalidateQueries({ queryKey: collectionKeys.lists });
}
