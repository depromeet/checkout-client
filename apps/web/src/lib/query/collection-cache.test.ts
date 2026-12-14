// 잡으려는 실패: 원문을 열거나 지운 뒤 컬렉션 메인에 돌아오면 현황 개수가 옛 값으로 보였다가 다시 받을 때 줄어든다(#305).
// 두 번 불러 두 번 줄거나, 개수에 들지 않은 저장물(카드에 없음)로 개수가 줄어도 안 된다.
import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it } from 'vitest';

import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
import { getItemsSchema } from '@/lib/api/get-items.schema';
import {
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
    }),
  );
  client.setQueryData(collectionKeys.list('ALL'), {
    pages: [getItemsSchema.parse({ items: cards, count: 5, nextCursor: null })],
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

  it('현황을 다시 받아 서버 값으로 맞춘다', () => {
    seed([card(1, { confirmed: false, bookmarked: false })]);

    removeCollectionItem(client, 1);

    expect(client.getQueryState(collectionKeys.summary)).toMatchObject({
      isInvalidated: true,
    });
  });
});
