import type { InfiniteData } from '@tanstack/react-query';

import type { ItemCard } from '@/features/collection/api/collection-item.schema';
import type { ItemSummary } from '@/features/collection/api/get-item-summary.schema';
import type { ItemDetail } from '@/features/collection/api/get-item.schema';
import type { ItemPage } from '@/features/collection/api/get-items.schema';

/** S-2 목록 캐시 — 이어 불러오기 쪽들 */
export type ItemListData = InfiniteData<ItemPage, string | null>;

// ── 캐시 고치기 ───────────────────────────────────────

/** 카드와 상세가 같이 가진 값 중 저장으로 바뀌는 것 */
export type ItemPatch = Partial<Pick<ItemCard, 'bookmarked' | 'memo'>>;

function patchCards<T extends ItemCard>(
  cards: T[],
  itemId: number,
  patch: ItemPatch,
) {
  return cards.map((card) =>
    card.itemId === itemId ? { ...card, ...patch } : card,
  );
}

export function patchDetail(detail: ItemDetail, patch: ItemPatch): ItemDetail {
  return { ...detail, ...patch };
}

/** 최근 저장한 정보 카드 중 이 저장물을 고친다 */
export function patchSummaryItem(
  summary: ItemSummary,
  itemId: number,
  patch: ItemPatch,
): ItemSummary {
  return { ...summary, recent: patchCards(summary.recent, itemId, patch) };
}

/** 목록의 모든 쪽에서 이 저장물을 고친다 */
export function patchListItem(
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

/**
 * 캐시에 보이는 이 저장물의 북마크 상태. 상세를 먼저 믿고, 없으면 최근 저장한 정보 · 목록 카드에서 찾는다.
 * 어디에도 없으면 null
 */
export function findBookmarked(
  itemId: number,
  detail: ItemDetail | undefined,
  summary: ItemSummary | undefined,
  lists: ItemListData[],
) {
  if (detail !== undefined) return detail.bookmarked;
  const cards = [
    ...(summary === undefined ? [] : summary.recent),
    ...lists.flatMap((data) => data.pages.flatMap((page) => page.items)),
  ];
  const card = cards.find((item) => item.itemId === itemId);
  return card === undefined ? null : card.bookmarked;
}

/**
 * 북마크를 `next` 로 바꿀 때 북마크 개수가 움직일 양. 캐시가 이미 그 상태면 0 —
 * 되돌릴 때도 같은 값을 써서, 연달아 누른 뒤 되돌려도 개수가 두 번 움직이지 않는다
 */
export function bookmarkCountDelta(current: boolean | null, next: boolean) {
  if (current === next) return 0;
  return next ? 1 : -1;
}

export function shiftSummaryBookmarkCount(
  summary: ItemSummary,
  delta: number,
): ItemSummary {
  return {
    ...summary,
    bookmarked: { count: summary.bookmarked.count + delta },
  };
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

// ── 북마크 연달아 누르기 ──────────────────────────────

/**
 * 저장물 하나에 걸린 북마크 요청 줄. 요청이 하나도 없으면 줄도 없다(undefined).
 * 같은 저장물의 요청은 앞 응답을 받은 뒤 보내므로(`scope`), 결과는 누른 순서대로 온다.
 * 누름은 앞 결과보다 먼저 올 수 있다 (C-44)
 */
export interface BookmarkQueue {
  /**
   * 서버가 마지막으로 확인해 준 북마크 상태. 처음 누르기 직전 캐시 값으로 시작해 성공할 때마다 바꾼다.
   * 캐시 어디에도 없던 저장물이면 null
   */
  confirmed: boolean | null;
  /** 결과를 아직 받지 않은 요청 수 */
  pending: number;
}

export type BookmarkEvent =
  | { type: 'press'; current: boolean | null }
  | { type: 'success'; bookmarked: boolean }
  | { type: 'failure' };

/**
 * 캐시에 할 일. 줄이 비는 때(마지막 결과)만 `none` 이 아니다.
 * `settle` — 최종 상태가 정해졌다. 북마크 목록은 이때 한 번만 정리한다(꺼짐이면 빼고, 켜짐이면 다시 받는다).
 * 앞 결과마다 정리하면 뒤 요청이 아직 안 끝나 캐시와 서버가 다른 때에 목록을 고치게 된다.
 * `revert` 가 true 면 마지막 요청이 실패한 것이라, 정리 전에 카드 값 · 개수를 `bookmarked` 로 되돌린다
 */
export type BookmarkAction =
  | { type: 'none' }
  | { type: 'settle'; bookmarked: boolean; revert: boolean }
  | { type: 'refetch' };

/**
 * 북마크 요청 줄의 다음 상태와 캐시에 할 일.
 * 실패해도 뒤 요청이 남아 있으면 되돌리지 않는다 — 그 결과가 최종 상태다.
 * 마지막 요청이 실패하면 서버가 마지막으로 확인해 준 상태로 되돌린다. 다시 받기로 맞추지 않는 것은
 * 오프라인이면 그것도 실패해 화면이 틀린 채 남아서다. 되돌릴 값을 모를 때만 다시 받는다
 */
export function nextBookmarkQueue(
  queue: BookmarkQueue | undefined,
  event: BookmarkEvent,
): { queue: BookmarkQueue | undefined; action: BookmarkAction } {
  if (event.type === 'press') {
    return {
      queue:
        queue === undefined
          ? { confirmed: event.current, pending: 1 }
          : { ...queue, pending: queue.pending + 1 },
      action: { type: 'none' },
    };
  }

  const pending = queue === undefined ? 0 : queue.pending - 1;
  const confirmed =
    event.type === 'success'
      ? event.bookmarked
      : queue === undefined
        ? null
        : queue.confirmed;
  const next = pending > 0 ? { confirmed, pending } : undefined;

  if (pending > 0) return { queue: next, action: { type: 'none' } };
  if (event.type === 'success') {
    return {
      queue: next,
      action: { type: 'settle', bookmarked: event.bookmarked, revert: false },
    };
  }
  if (confirmed === null) return { queue: next, action: { type: 'refetch' } };
  return {
    queue: next,
    action: { type: 'settle', bookmarked: confirmed, revert: true },
  };
}
