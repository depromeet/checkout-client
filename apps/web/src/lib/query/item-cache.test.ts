// 잡으려는 실패: 저장물을 지운 뒤 컬렉션이나 가져오기 목록에 카드가 남거나, 화면을 떠나기 전에 상세가 다시 조회된다.
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';

import { getImportItemsSchema } from '@/lib/api/get-import-items.schema';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { getItemsSchema } from '@/lib/api/get-items.schema';
import { syncDeletedItem } from '@/lib/query/item-cache';
import {
  chatKeys,
  collectionKeys,
  importKeys,
} from '@/lib/query/item-cache-keys';

it('삭제한 저장물은 목록에서 빼고, 열린 상세는 다시 받지 않는다', async () => {
  const client = new QueryClient();
  const itemId = 5;
  const savedAt = '2026-12-10T00:00:00Z';
  const card = {
    itemId,
    cardType: 'A',
    title: '저장한 글',
    savedAt,
    platform: 'BLOG',
    platformName: '블로그',
    thumbnailUrl: null,
    confirmed: false,
    bookmarked: false,
    memo: null,
  };
  const detail = getItemSchema.parse({
    ...card,
    originalUrl: 'https://example.com/post',
    category: null,
    processStatus: 'FAILED',
    failReason: 'TEMPORARY',
    linkOnly: false,
    retry: 'AVAILABLE',
    reclassify: 'HIDDEN',
    reclassifyResult: null,
  });
  const collectionList = getItemsSchema.parse({
    items: [
      {
        ...card,
        itemType: 'LINK',
        originalUrl: 'https://example.com/post',
        category: null,
        processStatus: 'FAILED',
      },
    ],
    count: 1,
    counts: null,
    nextCursor: null,
  });
  const importList = getImportItemsSchema.parse({
    items: [
      {
        ...detail,
        chip: 'FAILED',
        retryable: true,
        requestedAt: savedAt,
        memoNeeded: false,
        reclassifying: false,
        inCollection: false,
      },
    ],
    counts: { all: 1, unclassified: 1 },
    nextCursor: null,
  });
  const summary = getItemSummarySchema.parse({
    unconfirmed: { count: 1, lastSavedAt: savedAt, thumbnailUrl: null },
    total: { count: 1 },
    bookmarked: { count: 0 },
    recent: [card],
    categories: [],
    attentionCount: 0,
    inProgressCount: 0,
  });

  const detailKey = collectionKeys.detail(itemId);
  const collectionKey = collectionKeys.list('ALL');
  const importListKeys = [
    importKeys.items('ALL'),
    importKeys.items('UNCLASSIFIED'),
  ];
  client.setQueryData(detailKey, detail);
  client.setQueryData(collectionKey, {
    pages: [collectionList],
    pageParams: [null],
  });
  for (const key of importListKeys) {
    client.setQueryData(key, { pages: [importList], pageParams: [null] });
  }
  client.setQueryData(collectionKeys.summary, summary);
  client.setQueryData(chatKeys.current, { pages: [], pageParams: [] });
  const fetchDetail = vi.fn(() => Promise.resolve(detail));
  const unsubscribe = new QueryObserver(client, {
    queryKey: detailKey,
    queryFn: fetchDetail,
    staleTime: Infinity,
  }).subscribe(() => {});

  try {
    await syncDeletedItem(client, itemId);
    expect(client.getQueryData(collectionKey)).toMatchObject({
      pages: [{ count: 0, items: [] }],
    });
    // 현황 개수도 다시 받기 전에 줄어 있다(#305) — 미확인이 0개면 썸네일 · 시각도 비운다
    expect(client.getQueryData(collectionKeys.summary)).toMatchObject({
      unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
      total: { count: 0 },
      bookmarked: { count: 0 },
      recent: [],
    });
    for (const key of importListKeys) {
      expect(client.getQueryData(key)).toMatchObject({
        pages: [{ items: [] }],
      });
      expect(client.getQueryState(key)).toMatchObject({ isInvalidated: true });
    }
    expect(client.getQueryState(chatKeys.current)).toMatchObject({
      isInvalidated: true,
    });
    expect(client.getQueryState(detailKey)).toMatchObject({
      data: detail,
      isInvalidated: true,
    });
    expect(fetchDetail).not.toHaveBeenCalled();
  } finally {
    unsubscribe();
    client.clear();
  }
});
