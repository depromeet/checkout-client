import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import type {
  DisplayCategory,
  ItemCard,
} from '@/lib/api/collection-item.schema';
import type {
  AttentionGroup,
  AttentionPage,
} from '@/lib/api/get-attention-items.schema';
import type { ItemSummary } from '@/lib/api/get-item-summary.schema';
import type { ItemDetail } from '@/lib/api/get-item.schema';
import type {
  ItemPage,
  ListCard,
  ListCounts,
} from '@/lib/api/get-items.schema';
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
  patch: Partial<T>,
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
  patch: Partial<ListCard>,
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

/** 받아 둔 목록 모두 — 종류 · 카테고리 · 탭마다 따로 있다 */
export function cachedLists(queryClient: QueryClient) {
  return queryClient
    .getQueriesData<ItemListData>({ queryKey: collectionKeys.lists })
    .flatMap(([, data]) => (data === undefined ? [] : [data]));
}

/** 받아 둔 목록들에서 이 저장물의 카드를 찾는다. 없으면 null */
export function findListCard(lists: ItemListData[], itemId: number) {
  const card = lists
    .flatMap((data) => data.pages.flatMap((page) => page.items))
    .find((item) => item.itemId === itemId);
  return card === undefined ? null : card;
}

/** 항목을 본 목록의 개수만 바로 맞춘다. 아직 받지 않은 쪽은 서버 조회로 맞춘다. */
function removeListItemAndCount(data: ItemListData, itemId: number) {
  const card = findListCard([data], itemId);
  return card === null
    ? data
    : shiftListCount(removeListItem(data, itemId), -1, card);
}

/** 탭과 "미확인만 보기"의 개수를 정하는 저장물 값 */
type CountedCard = Pick<ListCard, 'itemType' | 'confirmed'>;

function shiftCounts(
  counts: ListCounts,
  { itemType, confirmed }: CountedCard,
  delta: number,
): ListCounts {
  return {
    link: counts.link + (itemType === 'LINK' ? delta : 0),
    image: counts.image + (itemType === 'IMAGE' ? delta : 0),
    unconfirmed: counts.unconfirmed + (confirmed ? 0 : delta),
  };
}

/**
 * 저장물 하나가 목록에 들어오거나(1) 빠질 때(-1) 개수를 움직인다. 개수는 첫 쪽에만 있다 (S-2).
 * `card` 는 탭 · 미확인 개수(`counts`)도 같이 움직이려고 받는다. 카드를 모르거나 그 개수에는 그대로 남으면 null
 */
export function shiftListCount(
  data: ItemListData,
  delta: number,
  card: CountedCard | null,
): ItemListData {
  const [first, ...rest] = data.pages;
  if (first === undefined || first.count === null) return data;
  const { counts } = first;
  return {
    ...data,
    pages: [
      {
        ...first,
        count: first.count + delta,
        counts:
          counts === null || card === null
            ? counts
            : shiftCounts(counts, card, delta),
      },
      ...rest,
    ],
  };
}

/** 확인으로 바뀔 저장물을 이 목록의 미확인 개수에서 뺀다. 목록에 없거나 이미 확인했으면 그대로 둔다 */
function subtractUnconfirmed(data: ItemListData, itemId: number): ItemListData {
  const card = findListCard([data], itemId);
  const [first, ...rest] = data.pages;
  if (card === null || card.confirmed || first.counts === null) return data;
  const { counts } = first;
  return {
    ...data,
    pages: [
      { ...first, counts: { ...counts, unconfirmed: counts.unconfirmed - 1 } },
      ...rest,
    ],
  };
}

/** 미확인만 보는 목록 — 확인하면 여기서만 빠진다 (INSIGHT-02) */
const UNCONFIRMED_LIST_KEYS = [
  collectionKeys.list('ALL', { confirmed: false }),
  collectionKeys.list('BOOKMARKED', { confirmed: false }),
];

/** 현황 개수를 정하는 저장물 상태 */
interface CountedState extends Pick<ItemCard, 'confirmed' | 'bookmarked'> {
  /** 상세를 받은 저장물만 안다. 모르거나 카테고리가 없으면 null */
  categoryCode: string | null;
}

/** 현황 개수에 더할 값 */
interface SummaryShift {
  unconfirmed: number;
  total: number;
  bookmarked: number;
}

/** 카테고리 진열대의 개수를 움직인다 (S-1 `categories`). 카테고리를 모르면(null) 그대로 둔다 */
export function shiftCategoryCount(
  summary: ItemSummary,
  categoryCode: string | null,
  delta: number,
): ItemSummary {
  return {
    ...summary,
    categories: summary.categories.map((category) =>
      category.code === categoryCode
        ? { ...category, count: Math.max(0, category.count + delta) }
        : category,
    ),
  };
}

/** 현황 개수를 움직인다. 미확인이 0개가 되면 서버처럼 최근 저장 시각 · 썸네일도 비운다 (S-1) */
function shiftSummaryCounts(
  summary: ItemSummary,
  shift: SummaryShift,
): ItemSummary {
  const unconfirmed = Math.max(
    0,
    summary.unconfirmed.count + shift.unconfirmed,
  );
  return {
    ...summary,
    unconfirmed:
      unconfirmed === 0
        ? { count: 0, lastSavedAt: null, thumbnailUrl: null }
        : { ...summary.unconfirmed, count: unconfirmed },
    total: { count: Math.max(0, summary.total.count + shift.total) },
    bookmarked: {
      count: Math.max(0, summary.bookmarked.count + shift.bookmarked),
    },
  };
}

/**
 * 현황 개수에 든 저장물의 확인 · 북마크 상태. 상태는 상세가 있으면 상세, 없으면 카드에서 읽는다.
 * 컬렉션 카드(최근 저장한 정보 · 목록)에 없으면 null — 정리 중처럼 개수에 들지 않은 저장물일 수 있어 개수를 건드리지 않는다
 */
function findCountedItem(
  queryClient: QueryClient,
  itemId: number,
): CountedState | null {
  const summary = queryClient.getQueryData<ItemSummary>(collectionKeys.summary);
  const cards = [
    ...(summary === undefined ? [] : summary.recent),
    ...cachedLists(queryClient).flatMap((data) =>
      data.pages.flatMap((page) => page.items),
    ),
  ];
  const card = cards.find((item) => item.itemId === itemId);
  if (card === undefined) return null;
  const detail = queryClient.getQueryData<ItemDetail>(
    collectionKeys.detail(itemId),
  );
  return detail === undefined
    ? { ...card, categoryCode: null }
    : { ...detail, categoryCode: categoryCodeOf(detail) };
}

function categoryCodeOf({ category }: Pick<ItemDetail, 'category'>) {
  return category === null ? null : category.code;
}

function shiftSummary(queryClient: QueryClient, shift: SummaryShift) {
  queryClient.setQueryData<ItemSummary>(collectionKeys.summary, (summary) =>
    summary === undefined ? summary : shiftSummaryCounts(summary, shift),
  );
}

/** 이 저장물이 보이는 모든 캐시(상세 · 최근 저장한 정보 · 목록)를 같은 값으로 고친다 */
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

/**
 * 고른 카테고리를 받아 둔 목록에 바로 반영한다 — 카드의 배지를 바꾸고, 앞 카테고리의 목록에서는 뺀다.
 * 다시 받기만 기다리면 목록에 돌아온 뒤 옛 카테고리가 보였다 바뀐다. 새 카테고리의 목록은 어디에 끼울지 알 수 없어 다시 받아 맞춘다
 */
export function moveListItemCategory(
  queryClient: QueryClient,
  itemId: number,
  category: DisplayCategory,
) {
  const card = findListCard(cachedLists(queryClient), itemId);
  if (card === null) return;
  if (card.category !== null && card.category.code !== category.code)
    queryClient.setQueriesData<ItemListData>(
      {
        queryKey: collectionKeys.list('ALL', { category: card.category.code }),
      },
      (data) =>
        data === undefined ? data : removeListItemAndCount(data, itemId),
    );
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionKeys.lists },
    (data) =>
      data === undefined ? data : patchListItem(data, itemId, { category }),
  );
}

/** S-13 묶음 하나의 캐시 — 이어 불러오기 쪽들 */
type AttentionListData = InfiniteData<AttentionPage>;

/** 묶음마다 `counts` 에서 읽을 칸 */
const ATTENTION_COUNT_KEY = {
  RETRY: 'retry',
  MEMO: 'memo',
} as const satisfies Record<AttentionGroup, string>;

/** 묶음 전체 개수 — 아직 이어 받지 않은 것도 센다. 첫 쪽에만 온다 */
export function attentionGroupCount(
  { pages }: Pick<AttentionListData, 'pages'>,
  group: AttentionGroup,
) {
  const [first] = pages;
  return first === undefined || first.counts === null
    ? pages.flatMap(({ items }) => items).length
    : first.counts[ATTENTION_COUNT_KEY[group]];
}

/** 묶음에서 이 저장물을 빼고 그 묶음의 개수를 줄인다 */
function withoutAttentionItem(
  data: AttentionListData,
  group: AttentionGroup,
  itemId: number,
): AttentionListData {
  const key = ATTENTION_COUNT_KEY[group];
  return {
    ...data,
    pages: data.pages.map(({ counts, items, ...page }) => ({
      ...page,
      counts: counts === null ? null : { ...counts, [key]: counts[key] - 1 },
      items: items.filter(({ card }) => card.itemId !== itemId),
    })),
  };
}

/**
 * 메모를 저장했거나 카테고리를 골랐거나 지운 저장물을 확인이 필요한 정보에서 뺀다 (S-13).
 * 대시보드로 돌아갔을 때 배너가 옛 개수로 보였다 줄지 않게 현황의 개수도 바로 줄인다. 목록은 다시 받아 서버와 맞춘다
 */
export function removeAttentionItem(queryClient: QueryClient, itemId: number) {
  for (const group of ['RETRY', 'MEMO'] as const) {
    // 모두 모은 목록과 이번에 담은 것만 모은 목록에 같이 있을 수 있다
    const listed = queryClient
      .getQueriesData<AttentionListData>({
        queryKey: collectionKeys.attention(group),
      })
      .flatMap(([queryKey, data]) =>
        data !== undefined &&
        data.pages.some(({ items }) =>
          items.some(({ card }) => card.itemId === itemId),
        )
          ? [{ queryKey, data }]
          : [],
      );
    if (listed.length === 0) continue;
    for (const { queryKey, data } of listed)
      queryClient.setQueryData<AttentionListData>(
        queryKey,
        withoutAttentionItem(data, group, itemId),
      );
    queryClient.setQueryData<ItemSummary>(collectionKeys.summary, (summary) =>
      summary === undefined
        ? summary
        : {
            ...summary,
            attentionCount: Math.max(0, summary.attentionCount - 1),
          },
    );
  }
  void queryClient.invalidateQueries({ queryKey: collectionKeys.attentions });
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
  // 현황 미확인 개수도 바로 줄인다 — 다시 받기만 기다리면 메인에 돌아온 뒤 옛 숫자가 보였다 줄어든다(#305).
  // 썸네일은 다음 미확인 저장물을 캐시로 알 수 없어 다시 받아 바꾼다
  const counted = findCountedItem(queryClient, itemId);
  if (counted !== null && !counted.confirmed) {
    shiftSummary(queryClient, { unconfirmed: -1, total: 0, bookmarked: 0 });
  }
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionKeys.lists },
    (data) => (data === undefined ? data : subtractUnconfirmed(data, itemId)),
  );
  for (const queryKey of UNCONFIRMED_LIST_KEYS)
    queryClient.setQueriesData<ItemListData>({ queryKey }, (data) =>
      // 저장물은 그대로 있어 탭 개수는 두고 이 목록의 개수만 줄인다
      data === undefined || findListCard([data], itemId) === null
        ? data
        : shiftListCount(removeListItem(data, itemId), -1, null),
    );
  patchCollectionItem(queryClient, itemId, { confirmed: true });
  void queryClient.invalidateQueries({
    queryKey: collectionKeys.summary,
  });
  void queryClient.invalidateQueries({ queryKey: collectionKeys.lists });
}

/**
 * 없어진 저장물을 컬렉션 캐시에서 뺀다 — 목록과 개수, 최근 저장한 정보, 현황 · 카테고리 개수(#305). 현황은 다시 받아 서버 값으로 맞춘다.
 * 상세 조회 404(S-3)와 삭제(S-10)가 같이 쓴다. 두 번 불러도 결과가 같다 — 두 번째는 카드가 없어 개수를 건드리지 않는다
 */
export function removeCollectionItem(queryClient: QueryClient, itemId: number) {
  const counted = findCountedItem(queryClient, itemId);
  if (counted !== null) {
    shiftSummary(queryClient, {
      unconfirmed: counted.confirmed ? 0 : -1,
      total: -1,
      bookmarked: counted.bookmarked ? -1 : 0,
    });
    queryClient.setQueryData<ItemSummary>(collectionKeys.summary, (summary) =>
      summary === undefined
        ? summary
        : shiftCategoryCount(summary, counted.categoryCode, -1),
    );
  }
  queryClient.setQueriesData<ItemListData>(
    { queryKey: collectionKeys.lists },
    (data) =>
      data === undefined ? data : removeListItemAndCount(data, itemId),
  );
  queryClient.setQueryData<ItemSummary>(collectionKeys.summary, (data) =>
    data === undefined ? data : removeSummaryItem(data, itemId),
  );
  removeAttentionItem(queryClient, itemId);
  void queryClient.invalidateQueries({
    queryKey: collectionKeys.summary,
  });
  void queryClient.invalidateQueries({ queryKey: collectionKeys.lists });
}
