// 잡으려는 실패: 서버 컬렉션 스펙의 응답 예시를 스키마가 계약 불일치로 거부하거나, 깨진 응답을 통과시키는 것
import { describe, expect, it } from 'vitest';

import { chooseItemCategorySchema } from '@/features/collection/api/choose-item-category.schema';
import { itemCardSchema } from '@/features/collection/api/collection-item.schema';
import { getCategoriesSchema } from '@/features/collection/api/get-categories.schema';
import { getItemSummarySchema } from '@/features/collection/api/get-item-summary.schema';
import { getItemSchema } from '@/features/collection/api/get-item.schema';
import { getItemsSchema } from '@/features/collection/api/get-items.schema';
import { updateItemMemoSchema } from '@/features/collection/api/update-item-memo.schema';

// spec `be/api-collection.md` 2절 저장물 카드 예시 그대로 (주소만 바꿈)
const specCard = {
  itemId: 55,
  cardType: 'A',
  title: '노션 회의록 템플릿',
  thumbnailUrl: 'https://example.com/thumb.png',
  platform: 'NOTION',
  platformName: '노션',
  savedAt: '2026-12-12T03:00:00Z',
  memo: null,
  confirmed: false,
  bookmarked: true,
};

// spec S-3 예시 그대로 (주소만 바꿈)
const specDetail = {
  itemId: 55,
  title: '주말 브런치 맛집 정리',
  thumbnailUrl: 'https://example.com/thumb.png',
  platform: 'YOUTUBE',
  platformName: '유튜브',
  savedAt: '2026-12-12T03:00:00Z',
  originalUrl: 'https://www.youtube.com/watch?v=abc123&t=90',
  confirmed: false,
  bookmarked: false,
  memo: '주말에 갈 곳',
  category: { code: 'PLACE', name: '맛집·장소' },
  processStatus: 'DONE',
  failReason: null,
  retry: 'HIDDEN',
  linkOnly: false,
  reclassify: 'HIDDEN',
  reclassifyResult: null,
};

describe('컬렉션 응답 스키마', () => {
  it('스펙의 S-1 · S-2 · S-3 응답 예시를 받는다', () => {
    expect(
      getItemSummarySchema.safeParse({
        unconfirmed: {
          count: 12,
          lastSavedAt: '2026-12-12T03:00:00Z',
          thumbnailUrls: ['https://example.com/a.png', null],
        },
        total: { count: 30 },
        bookmarked: { count: 4 },
        recent: [specCard],
      }).success,
    ).toBe(true);

    expect(
      getItemsSchema.safeParse({
        count: 12,
        items: [specCard],
        nextCursor: 'MjAyNi0xMi0xMlQwMzowMDowMC4xMjM0NTZafDU1',
      }).success,
    ).toBe(true);

    expect(getItemSchema.safeParse(specDetail).success).toBe(true);
  });

  it('저장물이 0개인 현황과 이어 받는 목록 페이지(count null · 끝)를 받는다', () => {
    expect(
      getItemSummarySchema.safeParse({
        unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrls: [] },
        total: { count: 0 },
        bookmarked: { count: 0 },
        recent: [],
      }).success,
    ).toBe(true);

    expect(
      getItemsSchema.safeParse({ count: null, items: [], nextCursor: null })
        .success,
    ).toBe(true);
  });

  it('C 유형 카드(제목 · 썸네일 · 플랫폼 이름 없음)를 받는다', () => {
    expect(
      itemCardSchema.safeParse({
        ...specCard,
        cardType: 'C',
        title: null,
        thumbnailUrl: null,
        platform: 'OTHER',
        platformName: null,
        memo: '나중에 볼 것',
      }).success,
    ).toBe(true);
  });

  it('서버가 소수점 초를 붙인 시각도 받는다', () => {
    expect(
      itemCardSchema.safeParse({
        ...specCard,
        savedAt: '2026-12-12T03:00:00.123456Z',
      }).success,
    ).toBe(true);
  });

  it('정리 실패 상세(failReason · retry)와 미분류(category null)를 받는다', () => {
    expect(
      getItemSchema.safeParse({
        ...specDetail,
        category: null,
        processStatus: 'FAILED',
        failReason: 'TEMPORARY',
        retry: 'AVAILABLE',
      }).success,
    ).toBe(true);
  });

  it('재분류에 실패한 미분류 상세(reclassifyResult)를 받고, 모르는 결과는 거부한다', () => {
    const unclassified = { ...specDetail, category: null };
    expect(
      getItemSchema.safeParse({
        ...unclassified,
        reclassifyResult: 'NOT_FOUND',
      }).success,
    ).toBe(true);
    expect(
      getItemSchema.safeParse({ ...unclassified, reclassifyResult: 'ERROR' })
        .success,
    ).toBe(true);
    expect(
      getItemSchema.safeParse({ ...unclassified, reclassifyResult: 'TIMEOUT' })
        .success,
    ).toBe(false);
  });

  it('S-6 · S-7 · S-8 응답 예시를 받는다', () => {
    expect(
      updateItemMemoSchema.safeParse({ memo: '주말에 갈 곳' }).success,
    ).toBe(true);
    expect(updateItemMemoSchema.safeParse({ memo: null }).success).toBe(true);
    expect(
      chooseItemCategorySchema.safeParse({
        category: { code: 'PLACE', name: '맛집·장소' },
      }).success,
    ).toBe(true);
    expect(
      getCategoriesSchema.safeParse({
        categories: [{ code: 'PLACE', name: '맛집·장소' }],
      }).success,
    ).toBe(true);
  });

  it('모르는 카드 유형 · 플랫폼 · 정리 상태 · 카테고리는 거부한다', () => {
    expect(
      itemCardSchema.safeParse({ ...specCard, cardType: 'D' }).success,
    ).toBe(false);
    expect(
      itemCardSchema.safeParse({ ...specCard, platform: 'INSTAGRAM' }).success,
    ).toBe(false);
    expect(
      getItemSchema.safeParse({ ...specDetail, processStatus: 'DELETED' })
        .success,
    ).toBe(false);
    expect(
      getItemSchema.safeParse({
        ...specDetail,
        category: { code: 'FOOD', name: '음식' },
      }).success,
    ).toBe(false);
  });

  it('최근 저장한 정보 5개 · 미확인 썸네일 3개처럼 스펙의 최대 개수를 넘으면 거부한다', () => {
    const summary = {
      unconfirmed: { count: 3, lastSavedAt: null, thumbnailUrls: [] },
      total: { count: 5 },
      bookmarked: { count: 0 },
      recent: [],
    };
    expect(
      getItemSummarySchema.safeParse({
        ...summary,
        recent: Array.from({ length: 5 }, (_, index) => ({
          ...specCard,
          itemId: index,
        })),
      }).success,
    ).toBe(false);
    expect(
      getItemSummarySchema.safeParse({
        ...summary,
        unconfirmed: {
          ...summary.unconfirmed,
          thumbnailUrls: [null, null, null],
        },
      }).success,
    ).toBe(false);
  });
});
