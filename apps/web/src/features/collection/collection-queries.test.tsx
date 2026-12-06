// 잡으려는 실패: 컬렉션 API(S-1 ~ S-3 · S-5 ~ S-8 · S-11)의 흐름을 쿼리 훅이 실제 api 클라이언트를 지나며
// 캐시에 잘못 반영하는 것 — 북마크를 되돌리지 못하거나, 개수가 어긋나거나, 저장한 메모가 카드와 상세에서 다르게 보이는 것.
// 서버 계약(봉투 · 204 · 에러 코드)이 위험이라 네트워크 층(fetch)을 흉내 낸다 (C-35)
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ItemFilter } from '@/features/collection/api/get-items.schema';
import {
  COLLECTION_PAGE_SIZE,
  useChooseItemCategory,
  useCollectionItems,
  useItemDetail,
  useItemSummary,
  useRecordItemView,
  useToggleBookmark,
  useUpdateItemMemo,
} from '@/features/collection/collection-queries';
import {
  buildItemDetail,
  buildItemDetails,
} from '@/features/collection/collection-test-data';
import { createFakeCollectionServer } from '@/features/collection/fake-collection-server';
import { ApiError } from '@/lib/api/api-error';
import { createQueryWrapper } from '@/test-utils/query-wrapper';

let fake = createFakeCollectionServer();

// ── 화면이 쓰는 방식 그대로 훅을 묶는다 ─────────────────────

const ITEM_ID = 1;

function useCollectionFlow(filter: ItemFilter) {
  const summary = useItemSummary();
  const list = useCollectionItems(filter);
  const detail = useItemDetail(ITEM_ID);
  return {
    summary,
    list,
    detail,
    /** 목록에 보이는 카드 전부 */
    cards:
      list.data === undefined
        ? []
        : list.data.pages.flatMap((page) => page.items),
    /** 이 필터의 전체 개수 — 첫 쪽에만 온다 */
    listCount: list.data === undefined ? null : list.data.pages[0].count,
    bookmark: useToggleBookmark(ITEM_ID),
    memo: useUpdateItemMemo(ITEM_ID),
    category: useChooseItemCategory(ITEM_ID),
    view: useRecordItemView(ITEM_ID),
  };
}

async function renderLoadedFlow(filter: ItemFilter = 'ALL') {
  const view = renderHook(() => useCollectionFlow(filter), {
    wrapper: createQueryWrapper().wrapper,
  });
  await waitFor(() => {
    expect(view.result.current.summary.isSuccess).toBe(true);
    expect(view.result.current.list.isSuccess).toBe(true);
    expect(view.result.current.detail.isSuccess).toBe(true);
  });
  return view;
}

type Flow = ReturnType<typeof useCollectionFlow>;

/** 상세 · 목록 카드 · 최근 저장한 정보 카드에 보이는 이 저장물 */
function shown(flow: Flow) {
  const card = flow.cards.find((item) => item.itemId === ITEM_ID);
  const recent =
    flow.summary.data === undefined
      ? undefined
      : flow.summary.data.recent.find((item) => item.itemId === ITEM_ID);
  return {
    detail: flow.detail.data,
    card,
    recent,
    bookmarkedCount:
      flow.summary.data === undefined
        ? null
        : flow.summary.data.bookmarked.count,
  };
}

const serverItem = () =>
  fake.state.items.find((item) => item.itemId === ITEM_ID);

const count = (call: string) =>
  fake.state.calls.filter((item) => item === call).length;

beforeEach(() => {
  fake = createFakeCollectionServer({ items: buildItemDetails(3) });
  vi.stubGlobal('fetch', ((input, init) =>
    fake.fetch(input, init)) satisfies typeof fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('컬렉션 조회', () => {
  it('목록은 한 번에 20개씩 받고, 전체 개수는 첫 쪽에만 온다', async () => {
    fake.state.items = buildItemDetails(COLLECTION_PAGE_SIZE + 5);
    const { result } = await renderLoadedFlow();
    expect(result.current.cards).toHaveLength(COLLECTION_PAGE_SIZE);
    expect(result.current.listCount).toBe(COLLECTION_PAGE_SIZE + 5);
    expect(result.current.list.hasNextPage).toBe(true);

    await act(() => result.current.list.fetchNextPage());
    await waitFor(() =>
      expect(result.current.cards).toHaveLength(COLLECTION_PAGE_SIZE + 5),
    );
    expect(result.current.list.hasNextPage).toBe(false);
    // 개수는 첫 쪽 값이 그대로 남는다
    expect(result.current.listCount).toBe(COLLECTION_PAGE_SIZE + 5);
  });

  it('없는 저장물의 상세는 ITEM_NOT_FOUND 로 실패한다', async () => {
    fake.state.items = [];
    const { result } = renderHook(() => useItemDetail(404), {
      wrapper: createQueryWrapper().wrapper,
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ApiError);
    expect(result.current.error).toMatchObject({ code: 'ITEM_NOT_FOUND' });
  });
});

describe('북마크 (S-5)', () => {
  it('응답 전에 상세 · 카드 · 개수가 바뀌고, 응답 뒤 서버와 같다', async () => {
    const { result } = await renderLoadedFlow();
    const release = fake.hold();

    act(() => result.current.bookmark.mutate(true));
    await waitFor(() =>
      expect(shown(result.current)).toMatchObject({
        detail: { bookmarked: true },
        card: { bookmarked: true },
        recent: { bookmarked: true },
        bookmarkedCount: 1,
      }),
    );
    expect(serverItem()).toMatchObject({ bookmarked: false });

    release();
    await waitFor(() => expect(result.current.bookmark.isSuccess).toBe(true));
    expect(serverItem()).toMatchObject({ bookmarked: true });
    expect(count('POST /api/v1/items/1/bookmark')).toBe(1);
  });

  it('실패하면 바꾸기 전 상태로 되돌린다', async () => {
    fake.state.failBookmarks = 1;
    const { result } = await renderLoadedFlow();

    act(() => result.current.bookmark.mutate(true));
    await waitFor(() => expect(result.current.bookmark.isError).toBe(true));
    expect(shown(result.current)).toMatchObject({
      detail: { bookmarked: false },
      card: { bookmarked: false },
      recent: { bookmarked: false },
      bookmarkedCount: 0,
    });
  });

  it('켜고 바로 끈 뒤 켜기만 실패하면, 끈 상태 그대로 개수가 두 번 움직이지 않는다', async () => {
    fake.state.failBookmarks = 1;
    const { result } = await renderLoadedFlow();
    const release = fake.hold();

    act(() => result.current.bookmark.mutate(true));
    act(() => result.current.bookmark.mutate(false));
    await waitFor(() =>
      expect(shown(result.current)).toMatchObject({
        card: { bookmarked: false },
        bookmarkedCount: 0,
      }),
    );

    release();
    await waitFor(() => expect(result.current.bookmark.isSuccess).toBe(true));
    expect(shown(result.current)).toMatchObject({
      detail: { bookmarked: false },
      card: { bookmarked: false },
      bookmarkedCount: 0,
    });
    expect(serverItem()).toMatchObject({ bookmarked: false });
    // 같은 저장물의 요청은 앞 응답을 받은 뒤 보낸다 (S-5)
    expect(fake.state.maxBookmarksInFlight).toBe(1);
    expect(
      fake.state.calls.filter((call) => call.includes('bookmark')),
    ).toEqual([
      'POST /api/v1/items/1/bookmark',
      'DELETE /api/v1/items/1/bookmark',
    ]);
  });

  it.each([
    // 앞 요청만 실패하고 뒤 요청이 성공하면 뒤 요청이 최종 상태다 (PR #45 리뷰)
    { presses: [true, false, true], failAt: [1], server: true, count: 1 },
    // 모두 실패하면 처음 누르기 전 상태로 돌아간다
    { presses: [true, false], failAt: [1, 2], server: false, count: 0 },
    // 앞 요청이 성공하고 마지막만 실패하면 앞 요청이 확인해 준 상태로 돌아간다
    { presses: [true, false], failAt: [2], server: true, count: 1 },
  ])(
    '연달아 $presses 를 누르고 실패가 섞여도 화면 · 개수가 서버와 같다',
    async ({ presses, failAt, server, count: bookmarkedCount }) => {
      fake.state.failBookmarkCalls = failAt;
      const { result } = await renderLoadedFlow();
      const release = fake.hold();

      for (const bookmarked of presses)
        act(() => result.current.bookmark.mutate(bookmarked));
      await waitFor(() =>
        expect(shown(result.current)).toMatchObject({
          card: { bookmarked: presses.at(-1) },
        }),
      );

      release();
      await waitFor(() =>
        expect(
          fake.state.calls.filter((call) => call.includes('bookmark')),
        ).toHaveLength(presses.length),
      );
      await waitFor(() =>
        expect(result.current.bookmark.isPending).toBe(false),
      );
      expect(serverItem()).toMatchObject({ bookmarked: server });
      expect(shown(result.current)).toMatchObject({
        detail: { bookmarked: server },
        card: { bookmarked: server },
        recent: { bookmarked: server },
        bookmarkedCount,
      });
    },
  );

  it('연달아 누르기가 끝난 뒤 다른 기기에서 바뀌었으면, 다음 실패는 새로 받은 상태로 되돌린다', async () => {
    fake.state.failBookmarkCalls = [2];
    const { result } = await renderLoadedFlow();

    act(() => result.current.bookmark.mutate(true));
    await waitFor(() => expect(result.current.bookmark.isSuccess).toBe(true));

    // 다른 기기에서 끄고, 이 화면이 다시 받았다
    fake.state.items = fake.state.items.map((item) =>
      item.itemId === ITEM_ID ? { ...item, bookmarked: false } : item,
    );
    await act(async () => {
      await Promise.all([
        result.current.detail.refetch(),
        result.current.summary.refetch(),
        result.current.list.refetch(),
      ]);
    });
    await waitFor(() =>
      expect(shown(result.current)).toMatchObject({
        detail: { bookmarked: false },
        card: { bookmarked: false },
        bookmarkedCount: 0,
      }),
    );

    act(() => result.current.bookmark.mutate(true));
    await waitFor(() => expect(result.current.bookmark.isError).toBe(true));
    expect(shown(result.current)).toMatchObject({
      detail: { bookmarked: false },
      card: { bookmarked: false },
      bookmarkedCount: 0,
    });
  });

  it('북마크 목록에서 끄면 응답을 받은 뒤 그 카드를 빼고 개수를 줄인다', async () => {
    fake.state.items = buildItemDetails(3, { bookmarked: true });
    const { result } = await renderLoadedFlow('BOOKMARKED');
    expect(result.current.listCount).toBe(3);
    const release = fake.hold();

    act(() => result.current.bookmark.mutate(false));
    await waitFor(() =>
      expect(shown(result.current)).toMatchObject({
        card: { bookmarked: false },
      }),
    );
    // 실패하면 되돌려야 하니 응답 전에는 빼지 않는다
    expect(result.current.cards).toHaveLength(3);

    release();
    await waitFor(() => expect(result.current.cards).toHaveLength(2));
    expect(result.current.listCount).toBe(2);
    expect(shown(result.current).bookmarkedCount).toBe(2);
  });
});

describe('메모 (S-6)', () => {
  it('서버가 다듬은 메모로 상세와 카드를 고치고, 지운 뒤 실행 취소는 지우기 전 메모로 다시 부른다', async () => {
    const { result } = await renderLoadedFlow();

    act(() => result.current.memo.mutate('  주말에 갈 곳  '));
    await waitFor(() =>
      expect(shown(result.current)).toMatchObject({
        detail: { memo: '주말에 갈 곳' },
        card: { memo: '주말에 갈 곳' },
        recent: { memo: '주말에 갈 곳' },
      }),
    );

    act(() => result.current.memo.mutate('   '));
    await waitFor(() =>
      expect(shown(result.current)).toMatchObject({
        detail: { memo: null },
        card: { memo: null },
      }),
    );

    act(() => result.current.memo.mutate('주말에 갈 곳'));
    await waitFor(() =>
      expect(shown(result.current)).toMatchObject({
        detail: { memo: '주말에 갈 곳' },
        card: { memo: '주말에 갈 곳' },
      }),
    );
    expect(serverItem()).toMatchObject({ memo: '주말에 갈 곳' });
  });

  it('200자를 넘으면 ITEM_MEMO_TOO_LONG 이고 캐시는 그대로다', async () => {
    const { result } = await renderLoadedFlow();

    act(() => result.current.memo.mutate('가'.repeat(201)));
    await waitFor(() => expect(result.current.memo.isError).toBe(true));
    expect(result.current.memo.error).toMatchObject({
      code: 'ITEM_MEMO_TOO_LONG',
    });
    expect(shown(result.current).detail).toMatchObject({ memo: null });
  });

  it('정리 중인 저장물이면 ITEM_MEMO_NOT_EDITABLE 이다', async () => {
    fake.state.items = [buildItemDetail({ processStatus: 'PROCESSING' })];
    const { result } = renderHook(() => useUpdateItemMemo(ITEM_ID), {
      wrapper: createQueryWrapper().wrapper,
    });

    act(() => result.current.mutate('메모'));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({
      code: 'ITEM_MEMO_NOT_EDITABLE',
    });
  });
});

describe('카테고리 (S-7)', () => {
  it('고르면 상세의 카테고리가 바뀌고, 다시 받아 재분류 버튼 · 결과도 서버와 같아진다', async () => {
    fake.state.items = [
      buildItemDetail({
        category: null,
        reclassify: 'AVAILABLE',
        reclassifyResult: 'NOT_FOUND',
      }),
    ];
    const { result } = await renderLoadedFlow();
    const detailCalls = count('GET /api/v1/items/1');

    act(() => result.current.category.mutate('SHOPPING'));
    await waitFor(() => expect(result.current.category.isSuccess).toBe(true));
    await waitFor(() =>
      expect(result.current.detail.data).toMatchObject({
        category: { code: 'SHOPPING', name: '제품·쇼핑' },
        reclassify: 'HIDDEN',
        reclassifyResult: null,
      }),
    );
    expect(count('GET /api/v1/items/1')).toBe(detailCalls + 1);
  });

  it('정리 중인 저장물이면 ITEM_CATEGORY_NOT_EDITABLE 이다', async () => {
    fake.state.items = [buildItemDetail({ processStatus: 'PENDING' })];
    const { result } = renderHook(() => useChooseItemCategory(ITEM_ID), {
      wrapper: createQueryWrapper().wrapper,
    });

    act(() => result.current.mutate('PLACE'));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({
      code: 'ITEM_CATEGORY_NOT_EDITABLE',
    });
  });
});

describe('조회 기록 (S-11)', () => {
  it('들어온 곳을 보내고, 상세를 다시 받지 않는다', async () => {
    const { result } = await renderLoadedFlow();
    const detailCalls = count('GET /api/v1/items/1');

    act(() => result.current.view.mutate('DASHBOARD'));
    await waitFor(() => expect(result.current.view.isSuccess).toBe(true));
    expect(fake.state.views).toEqual(['1 DASHBOARD']);
    expect(count('GET /api/v1/items/1')).toBe(detailCalls);
  });
});
