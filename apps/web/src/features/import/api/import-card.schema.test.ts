// 잡으려는 실패: 서버 스펙(`be/api-import.md`)의 응답 예시를 스키마가 계약 불일치로 거부하거나, 깨진 응답을 통과시키는 것
import { describe, expect, it } from 'vitest';

import { getImportItemsSchema } from '@/features/import/api/get-import-items.schema';
import { getImportLimitsSchema } from '@/features/import/api/get-import-limits.schema';
import { getImportStatusSchema } from '@/features/import/api/get-import-status.schema';
import { importCardSchema } from '@/features/import/api/import-card.schema';
import { retryItemSchema } from '@/features/import/api/retry-item.schema';
import { saveItemSchema } from '@/features/import/api/save-item.schema';

// 스펙 2절 정리 상태 카드 예시 그대로
const specCard = {
  itemId: 41,
  originalUrl: 'https://blog.naver.com/abc/223456',
  title: null,
  platform: 'BLOG',
  platformName: '네이버 블로그',
  chip: 'FAILED',
  failReason: 'TEMPORARY',
  retryable: true,
  memoNeeded: false,
  reclassifying: false,
  requestedAt: '2026-12-12T03:00:00Z',
  savedAt: '2026-12-12T03:00:00Z',
};

const pendingCard = {
  ...specCard,
  chip: 'PENDING',
  failReason: null,
  retryable: false,
};

const dailyLimit = (used: number, limit: number) => ({
  used,
  limit,
  resetAt: '2026-12-12T15:00:00Z',
});

describe('가져오기 응답 스키마', () => {
  it('스펙의 I-1 ~ I-5 응답 예시를 받는다', () => {
    expect(
      saveItemSchema.safeParse({
        alreadySaved: false,
        item: pendingCard,
        saveLimit: dailyLimit(4, 20),
      }).success,
    ).toBe(true);

    expect(
      getImportItemsSchema.safeParse({
        items: [specCard],
        nextCursor: 'MjAyNi0xMi0xMlQwMzowMDowMC4xMjM0NTZafDQx',
      }).success,
    ).toBe(true);

    expect(
      retryItemSchema.safeParse({
        item: pendingCard,
        retryLimit: dailyLimit(2, 5),
      }).success,
    ).toBe(true);

    expect(
      getImportLimitsSchema.safeParse({
        save: dailyLimit(3, 20),
        retry: dailyLimit(0, 5),
        reclassify: dailyLimit(1, 5),
      }).success,
    ).toBe(true);

    expect(
      getImportStatusSchema.safeParse({
        items: [{ ...pendingCard, chip: 'PROCESSING' }],
        completedItemIds: [42],
      }).success,
    ).toBe(true);
  });

  it('목록의 끝은 nextCursor 가 null 이다', () => {
    expect(
      getImportItemsSchema.safeParse({ items: [], nextCursor: null }).success,
    ).toBe(true);
  });

  it('정리가 끝난 미분류 카드는 칩 · 실패 원인이 null 이다', () => {
    expect(
      importCardSchema.safeParse({
        ...specCard,
        chip: null,
        failReason: null,
        retryable: false,
      }).success,
    ).toBe(true);
  });

  it('모르는 칩 · 실패 원인 · 플랫폼은 거부한다', () => {
    expect(
      importCardSchema.safeParse({ ...specCard, chip: 'DONE' }).success,
    ).toBe(false);
    expect(
      importCardSchema.safeParse({ ...specCard, failReason: 'TIMEOUT' })
        .success,
    ).toBe(false);
    expect(
      importCardSchema.safeParse({ ...specCard, platform: 'INSTAGRAM' })
        .success,
    ).toBe(false);
  });

  it('시각이 ISO 형식이 아니면 거부한다', () => {
    expect(
      importCardSchema.safeParse({ ...specCard, savedAt: '2026/12/12' })
        .success,
    ).toBe(false);
  });
});
