// 잡으려는 실패: 원문을 열거나 지운 뒤 컬렉션 메인에 돌아오면 현황 개수가 옛 값으로 보였다가 다시 받을 때 줄어든다(#305).
// 두 번 불러 두 번 줄거나, 개수에 들지 않은 저장물(카드에 없음)로 개수가 줄어도 안 된다.
// 확인하거나 지운 뒤 목록의 탭 · 미확인 개수가 옛 값으로 남거나, 확인한 것이 "미확인만 보기"에 남거나, 확인만 했는데 탭 개수가 줄어도 안 된다(#449).
// 메모를 저장한 저장물이 확인이 필요한 정보나 대시보드 배너 개수에 남거나, 다른 묶음의 개수가 줄어도 안 된다(#453).
// 지운 저장물의 카테고리 개수가 진열대에 옛 값으로 남거나 다른 카테고리가 줄어도 안 된다(#446).
// 상세에서 카테고리를 바꾸고 돌아온 목록에 옛 카테고리가 보였다 바뀌거나, 옮긴 카드가 앞 카테고리의 목록에 남아도 안 된다(#449).
import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it } from 'vitest';

import { getAttentionItemsSchema } from '@/lib/api/get-attention-items.schema';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { getItemsSchema } from '@/lib/api/get-items.schema';
import {
  moveListItemCategory,
  removeAttentionItem,
  removeCollectionItem,
  syncOpenedCollectionItem,
} from '@/lib/query/collection-cache';
import { collectionKeys } from '@/lib/query/item-cache-keys';

const savedAt = '2026-12-10T00:00:00Z';
const thumbnailUrl = 'https://example.com/thumb.png';

function card(
  itemId: number,
  state: { confirmed: boolean; bookmarked: boolean },
) {
  return {
    itemId,
    cardType: 'A',
    title: `저장한 글 ${itemId}`,
    savedAt,
    platform: 'BLOG',
    platformName: '블로그',
    thumbnailUrl: null,
    memo: null,
    itemType: 'LINK',
    originalUrl: 'https://example.com/post',
    category: null,
    processStatus: 'DONE',
    ...state,
  };
}

const client = new QueryClient();

afterEach(() => {
  client.clear();
});

function seed(cards: ReturnType<typeof card>[]) {
  client.setQueryData(
    collectionKeys.summary,
    getItemSummarySchema.parse({
      unconfirmed: { count: 3, lastSavedAt: savedAt, thumbnailUrl },
      total: { count: 5 },
      bookmarked: { count: 2 },
      recent: cards,
      categories: [
        { code: 'PLACE', name: '맛집·장소', count: 3, thumbnailUrl: null },
        { code: 'ETC', name: '기타', count: 1, thumbnailUrl: null },
      ],
      attentionCount: 0,
      inProgressCount: 0,
    }),
  );
  client.setQueryData(collectionKeys.list('ALL'), {
    pages: [
      getItemsSchema.parse({
        items: cards,
        count: 5,
        counts: null,
        nextCursor: null,
      }),
    ],
    pageParams: [null],
  });
}

function summaryCounts() {
  const summary = getItemSummarySchema.parse(
    client.getQueryData(collectionKeys.summary),
  );
  return {
    unconfirmed: summary.unconfirmed.count,
    total: summary.total.count,
    bookmarked: summary.bookmarked.count,
  };
}

function categoryCounts() {
  const { categories } = getItemSummarySchema.parse(
    client.getQueryData(collectionKeys.summary),
  );
  return Object.fromEntries(categories.map(({ code, count }) => [code, count]));
}

describe('syncOpenedCollectionItem', () => {
  it('미확인 저장물의 원문을 열면 현황 미확인 개수를 바로 하나 줄인다 — 두 번 불러도 한 번만', async () => {
    seed([card(1, { confirmed: false, bookmarked: false })]);

    await syncOpenedCollectionItem(client, 1);
    await syncOpenedCollectionItem(client, 1);

    expect(summaryCounts()).toEqual({
      unconfirmed: 2,
      total: 5,
      bookmarked: 2,
    });
  });

  it('이미 확인한 저장물이나 카드에 없는 저장물은 개수를 그대로 둔다', async () => {
    seed([card(1, { confirmed: true, bookmarked: false })]);

    await syncOpenedCollectionItem(client, 1);
    await syncOpenedCollectionItem(client, 99);

    expect(summaryCounts()).toEqual({
      unconfirmed: 3,
      total: 5,
      bookmarked: 2,
    });
  });
});

describe('removeCollectionItem', () => {
  it('지운 저장물만큼 전체와, 해당하면 미확인 · 북마크 개수를 바로 줄인다 — 두 번 불러도 한 번만', () => {
    seed([
      card(1, { confirmed: true, bookmarked: true }),
      card(2, { confirmed: false, bookmarked: false }),
    ]);

    removeCollectionItem(client, 1);
    removeCollectionItem(client, 1);
    expect(summaryCounts()).toEqual({
      unconfirmed: 3,
      total: 4,
      bookmarked: 1,
    });

    removeCollectionItem(client, 2);
    expect(summaryCounts()).toEqual({
      unconfirmed: 2,
      total: 3,
      bookmarked: 1,
    });
  });

  it('상세에서 지우면 그 저장물의 카테고리 개수도 바로 줄인다 — 두 번 불러도 한 번만', () => {
    seed([card(1, { confirmed: true, bookmarked: false })]);
    client.setQueryData(
      collectionKeys.detail(1),
      getItemSchema.parse({
        ...card(1, { confirmed: true, bookmarked: false }),
        originalUrl: 'https://example.com/post',
        category: { code: 'PLACE', name: '맛집·장소' },
        processStatus: 'DONE',
        failReason: null,
        retry: 'HIDDEN',
        linkOnly: false,
        reclassify: 'HIDDEN',
        reclassifyResult: null,
      }),
    );

    removeCollectionItem(client, 1);
    removeCollectionItem(client, 1);

    expect(categoryCounts()).toEqual({ PLACE: 2, ETC: 1 });
  });

  it('현황을 다시 받아 서버 값으로 맞춘다', () => {
    seed([card(1, { confirmed: false, bookmarked: false })]);

    removeCollectionItem(client, 1);

    expect(client.getQueryState(collectionKeys.summary)).toMatchObject({
      isInvalidated: true,
    });
  });
});

describe('목록의 탭 · 미확인 개수', () => {
  const link = card(1, { confirmed: false, bookmarked: false });
  const other = card(2, { confirmed: true, bookmarked: false });
  const tab = collectionKeys.list('ALL', { itemType: 'LINK' });
  const unconfirmedOnly = collectionKeys.list('ALL', {
    itemType: 'LINK',
    confirmed: false,
  });

  function seedTab() {
    const counts = { link: 2, image: 5, unconfirmed: 1 };
    const page = (count: number, items: (typeof link)[]) => ({
      pages: [getItemsSchema.parse({ count, counts, items, nextCursor: null })],
      pageParams: [null],
    });
    client.setQueryData(tab, page(2, [link, other]));
    client.setQueryData(unconfirmedOnly, page(1, [link]));
  }

  it('원문을 열면 미확인 개수만 줄고, 카드는 "미확인만 보기"에서만 빠진다', async () => {
    seedTab();

    await syncOpenedCollectionItem(client, 1);

    expect(client.getQueryData(tab)).toMatchObject({
      pages: [
        {
          count: 2,
          counts: { link: 2, image: 5, unconfirmed: 0 },
          items: [{ itemId: 1, confirmed: true }, { itemId: 2 }],
        },
      ],
    });
    expect(client.getQueryData(unconfirmedOnly)).toMatchObject({
      pages: [{ count: 0, items: [] }],
    });
  });

  it('지우면 그 탭의 개수와, 미확인이었으면 미확인 개수도 준다', () => {
    seedTab();

    removeCollectionItem(client, 1);

    expect(client.getQueryData(tab)).toMatchObject({
      pages: [
        {
          count: 1,
          counts: { link: 1, image: 5, unconfirmed: 0 },
          items: [{ itemId: 2 }],
        },
      ],
    });
  });
});

describe('moveListItemCategory', () => {
  const place = { code: 'PLACE', name: '맛집·장소' };
  const shopping = { code: 'SHOPPING', name: '제품·쇼핑' };
  const cards = [1, 2].map((itemId) => ({
    ...card(itemId, { confirmed: false, bookmarked: false }),
    category: place,
  }));
  const all = collectionKeys.list('ALL', { itemType: 'LINK' });
  const placeOnly = collectionKeys.list('ALL', {
    category: 'PLACE',
    itemType: 'LINK',
  });

  function seedLists() {
    const page = getItemsSchema.parse({
      count: 2,
      counts: { link: 2, image: 0, unconfirmed: 2 },
      items: cards,
      nextCursor: null,
    });
    for (const queryKey of [all, placeOnly])
      client.setQueryData(queryKey, { pages: [page], pageParams: [null] });
  }

  it('카드의 카테고리를 바꾸고, 앞 카테고리의 목록에서는 개수와 함께 뺀다', () => {
    seedLists();

    moveListItemCategory(client, 1, shopping);

    expect(client.getQueryData(all)).toMatchObject({
      pages: [
        {
          count: 2,
          items: [
            { itemId: 1, category: shopping },
            { itemId: 2, category: place },
          ],
        },
      ],
    });
    expect(client.getQueryData(placeOnly)).toMatchObject({
      pages: [
        {
          count: 1,
          counts: { link: 1, image: 0, unconfirmed: 1 },
          items: [{ itemId: 2 }],
        },
      ],
    });
  });

  it('같은 카테고리를 다시 고르면 목록에 그대로 둔다', () => {
    seedLists();

    moveListItemCategory(client, 1, place);

    expect(client.getQueryData(placeOnly)).toMatchObject({
      pages: [{ count: 2, items: [{ itemId: 1 }, { itemId: 2 }] }],
    });
  });
});

describe('removeAttentionItem', () => {
  function seedAttention() {
    client.setQueryData(
      collectionKeys.summary,
      getItemSummarySchema.parse({
        unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
        total: { count: 5 },
        bookmarked: { count: 0 },
        recent: [],
        categories: [],
        attentionCount: 3,
        inProgressCount: 0,
      }),
    );
    const page = (ids: number[]) => ({
      pages: [
        getAttentionItemsSchema.parse({
          counts: { retry: 2, memo: 1 },
          items: ids.map((itemId) => ({
            card: card(itemId, { confirmed: true, bookmarked: false }),
            failReason: null,
            retry: 'HIDDEN',
          })),
          nextCursor: null,
        }),
      ],
      pageParams: [null],
    });
    client.setQueryData(collectionKeys.attention('RETRY'), page([1, 2]));
    client.setQueryData(collectionKeys.attention('MEMO'), page([3]));
  }

  it('그 묶음과 배너의 개수를 하나 줄인다 — 두 번 불러도 한 번만', () => {
    seedAttention();

    removeAttentionItem(client, 1);
    removeAttentionItem(client, 1);

    expect(
      client.getQueryData(collectionKeys.attention('RETRY')),
    ).toMatchObject({
      pages: [{ counts: { retry: 1 }, items: [{ card: { itemId: 2 } }] }],
    });
    expect(client.getQueryData(collectionKeys.attention('MEMO'))).toMatchObject(
      {
        pages: [{ counts: { memo: 1 }, items: [{ card: { itemId: 3 } }] }],
      },
    );
    expect(client.getQueryData(collectionKeys.summary)).toMatchObject({
      attentionCount: 2,
    });
  });

  it('이번에 담은 것만 모은 목록에서도 빼고, 배너의 개수는 한 번만 줄인다', () => {
    seedAttention();
    const batchKey = collectionKeys.attention('RETRY', 7);
    client.setQueryData(
      batchKey,
      client.getQueryData(collectionKeys.attention('RETRY')),
    );

    removeAttentionItem(client, 1);

    for (const key of [batchKey, collectionKeys.attention('RETRY')])
      expect(client.getQueryData(key)).toMatchObject({
        pages: [{ counts: { retry: 1 }, items: [{ card: { itemId: 2 } }] }],
      });
    expect(client.getQueryData(collectionKeys.summary)).toMatchObject({
      attentionCount: 2,
    });
  });

  it('목록에 없는 저장물이면 개수를 그대로 둔다', () => {
    seedAttention();

    removeAttentionItem(client, 99);

    expect(client.getQueryData(collectionKeys.summary)).toMatchObject({
      attentionCount: 3,
    });
  });
});
