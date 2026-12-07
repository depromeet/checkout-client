// 잡으려는 실패: 북마크를 연달아 누르다 실패하면 화면이 서버와 다른 상태로 남거나, 북마크 개수가 틀어짐
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { itemCardSchema } from '@/features/collection/api/collection-item.schema';
import { getItemSummarySchema } from '@/features/collection/api/get-item-summary.schema';
import { getItemSchema } from '@/features/collection/api/get-item.schema';
import { getItemsSchema } from '@/features/collection/api/get-items.schema';
import {
  type BookmarkAction,
  type BookmarkEvent,
  type BookmarkQueue,
  type ItemListData,
  bookmarkCountDelta,
  findBookmarked,
  nextBookmarkQueue,
  shiftListCount,
} from '@/features/collection/utils';

/** 사건을 차례로 넣고, 사건마다 할 일과 마지막 줄을 돌려준다 */
function run(events: BookmarkEvent[]) {
  let queue: BookmarkQueue | undefined;
  const actions: BookmarkAction[] = [];
  for (const event of events) {
    const result = nextBookmarkQueue(queue, event);
    queue = result.queue;
    actions.push(result.action);
  }
  return { actions, queue };
}

const press = (current: boolean | null): BookmarkEvent => ({
  type: 'press',
  current,
});
const success = (bookmarked: boolean): BookmarkEvent => ({
  type: 'success',
  bookmarked,
});
const failure: BookmarkEvent = { type: 'failure' };
const none: BookmarkAction = { type: 'none' };
/** 마지막 결과가 성공 — 그 값이 최종 상태 */
const settled = (bookmarked: boolean): BookmarkAction => ({
  type: 'settle',
  bookmarked,
  revert: false,
});
/** 마지막 결과가 실패 — 서버가 확인해 준 값으로 되돌린 뒤 정리 */
const reverted = (bookmarked: boolean): BookmarkAction => ({
  type: 'settle',
  bookmarked,
  revert: true,
});

describe('nextBookmarkQueue', () => {
  it('한 번 눌러 성공하면 그 값으로 정리하고 줄이 비워진다', () => {
    const { actions, queue } = run([press(false), success(true)]);
    expect(actions).toEqual([none, settled(true)]);
    expect(queue).toBeUndefined();
  });

  it('한 번 눌러 실패하면 누르기 전 상태로 되돌린다', () => {
    const { actions, queue } = run([press(false), failure]);
    expect(actions.at(-1)).toEqual(reverted(false));
    expect(queue).toBeUndefined();
  });

  it('켜기 → 끄기 → 켜기에서 첫 켜기만 실패하면 되돌리지 않는다 — 마지막 켜기가 최종 상태다', () => {
    // 꺼진 저장물을 켜고(화면 켜짐) 끄고(꺼짐) 다시 켠다(켜짐). 결과는 누른 순서대로 온다
    const { actions, queue } = run([
      press(false),
      press(true),
      press(false),
      failure,
      success(false),
      success(true),
    ]);
    expect(actions).toEqual([none, none, none, none, none, settled(true)]);
    expect(queue).toBeUndefined();
  });

  it('켜기 → 끄기가 모두 실패하면 처음 상태(꺼짐)로 되돌린다', () => {
    const { actions } = run([press(false), press(true), failure, failure]);
    expect(actions.slice(2)).toEqual([none, reverted(false)]);
  });

  it('앞 요청이 성공한 뒤 마지막 요청이 실패하면, 누르기 전이 아니라 서버가 확인해 준 상태로 되돌린다', () => {
    const { actions } = run([
      press(false),
      press(true),
      success(true),
      failure,
    ]);
    expect(actions.at(-1)).toEqual(reverted(true));
  });

  it('줄이 끝난 뒤 다시 누르면 그때의 캐시 값에서 새로 시작한다 — 사이에 다른 기기에서 바뀐 값', () => {
    const first = run([press(false), success(true)]);
    expect(first.queue).toBeUndefined();
    // 다시 받은 캐시는 꺼짐(다른 기기에서 끔). 켜기가 실패하면 꺼짐으로
    const { actions } = run([press(false), failure]);
    expect(actions.at(-1)).toEqual(reverted(false));
  });

  it('끄기 → 켜기에서 끄기만 성공하면, 켜기 실패 때 꺼짐으로 되돌리고 꺼짐으로 정리한다 — 북마크 목록에서 뺀다', () => {
    // 끄기 성공 때는 캐시가 이미 켜짐(뒤 켜기)이라 정리하지 않는다. 정리는 마지막 결과에서 한 번
    const { actions, queue } = run([
      press(true),
      press(false),
      success(false),
      failure,
    ]);
    expect(actions).toEqual([none, none, none, reverted(false)]);
    expect(queue).toBeUndefined();
  });

  it('켜기 → 끄기에서 켜기가 먼저 성공해도 정리하지 않는다 — 뒤 끄기가 끝나기 전에 북마크 목록을 다시 받지 않게', () => {
    const { actions } = run([
      press(false),
      press(true),
      success(true),
      success(false),
    ]);
    expect(actions).toEqual([none, none, none, settled(false)]);
  });

  it('캐시 어디에도 없던 저장물이면 되돌릴 값을 몰라 다시 받는다', () => {
    const { actions } = run([press(null), failure]);
    expect(actions.at(-1)).toEqual({ type: 'refetch' });
  });
});

// ── 캐시 고치기 ───────────────────────────────────────

const cardInput: z.input<typeof itemCardSchema> = {
  itemId: 1,
  cardType: 'A',
  title: '주말 브런치 맛집 정리',
  thumbnailUrl: 'https://example.com/thumb.png',
  platform: 'YOUTUBE',
  platformName: '유튜브',
  savedAt: '2026-12-12T03:00:00Z',
  memo: null,
  confirmed: false,
  bookmarked: false,
};

function listData(pages: z.input<typeof getItemsSchema>[]): ItemListData {
  return {
    pages: pages.map((page) => getItemsSchema.parse(page)),
    pageParams: pages.map((_, index) => (index === 0 ? null : `c${index}`)),
  };
}

describe('bookmarkCountDelta', () => {
  it('켜면 1, 끄면 -1, 캐시가 이미 그 상태면 0', () => {
    expect(bookmarkCountDelta(false, true)).toBe(1);
    expect(bookmarkCountDelta(true, false)).toBe(-1);
    expect(bookmarkCountDelta(true, true)).toBe(0);
    expect(bookmarkCountDelta(null, true)).toBe(1);
  });
});

describe('shiftListCount', () => {
  it('전체 개수가 있는 첫 쪽만 움직인다', () => {
    const data = listData([
      { count: 3, items: [cardInput], nextCursor: 'c1' },
      { count: null, items: [], nextCursor: null },
    ]);
    const shifted = shiftListCount(data, -1);
    expect(shifted.pages.map((page) => page.count)).toEqual([2, null]);
  });

  it('비어 있거나 첫 쪽에 개수가 없으면 그대로 둔다', () => {
    const empty = listData([]);
    expect(shiftListCount(empty, 1)).toBe(empty);
    const noCount = listData([{ count: null, items: [], nextCursor: null }]);
    expect(shiftListCount(noCount, 1)).toBe(noCount);
  });
});

describe('findBookmarked', () => {
  const summary = getItemSummarySchema.parse({
    unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrls: [] },
    total: { count: 1 },
    bookmarked: { count: 1 },
    recent: [{ ...cardInput, bookmarked: true }],
  } satisfies z.input<typeof getItemSummarySchema>);

  const list = listData([{ count: 1, items: [cardInput], nextCursor: null }]);

  it('상세가 있으면 카드보다 상세를 믿는다', () => {
    const detail = getItemSchema.parse({
      itemId: 1,
      title: '주말 브런치 맛집 정리',
      thumbnailUrl: null,
      platform: 'YOUTUBE',
      platformName: '유튜브',
      savedAt: '2026-12-12T03:00:00Z',
      originalUrl: 'https://www.youtube.com/watch?v=abc123',
      confirmed: false,
      bookmarked: false,
      memo: null,
      category: null,
      processStatus: 'DONE',
      failReason: null,
      retry: 'HIDDEN',
      linkOnly: false,
      reclassify: 'HIDDEN',
      reclassifyResult: null,
    } satisfies z.input<typeof getItemSchema>);
    expect(findBookmarked(1, detail, summary, [list])).toBe(false);
  });

  it('상세가 없으면 최근 저장한 정보 · 목록 카드에서 찾고, 어디에도 없으면 null', () => {
    expect(findBookmarked(1, undefined, summary, [list])).toBe(true);
    expect(findBookmarked(1, undefined, undefined, [list])).toBe(false);
    expect(findBookmarked(2, undefined, summary, [list])).toBeNull();
  });
});
