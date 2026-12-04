// 잡으려는 실패: 서버 에러 코드를 다른 화면 상태로 잘못 나누는 것, 더 바뀌지 않을 카드까지 5초마다 확인하는 것
import { describe, expect, it } from 'vitest';

import { importCardSchema } from '@/features/import/api/import-card.schema';
import { pollingItemIds, toSaveErrorKind } from '@/features/import/utils';
import { ApiError } from '@/lib/api/api-error';

function httpError(code: string | null) {
  return new ApiError({
    kind: 'http',
    message: '요청 실패',
    url: '/api/v1/items',
    status: 400,
    code,
  });
}

const card = importCardSchema.parse({
  itemId: 1,
  originalUrl: 'https://example.com/a',
  title: null,
  platform: 'OTHER',
  platformName: 'example',
  chip: 'PENDING',
  failReason: null,
  retryable: false,
  memoNeeded: false,
  reclassifying: false,
  requestedAt: '2026-12-12T03:00:00Z',
  savedAt: '2026-12-12T03:00:00Z',
});

describe('toSaveErrorKind', () => {
  it('서버 에러 코드를 화면 상태로 나눈다', () => {
    expect(toSaveErrorKind(httpError('ITEM_INVALID_URL'))).toBe('invalidUrl');
    expect(toSaveErrorKind(httpError('ITEM_URL_TOO_LONG'))).toBe('urlTooLong');
    expect(toSaveErrorKind(httpError('ITEM_MEMO_TOO_LONG'))).toBe(
      'memoTooLong',
    );
    expect(toSaveErrorKind(httpError('ITEM_SAVE_LIMIT_EXCEEDED'))).toBe(
      'limitExceeded',
    );
    expect(toSaveErrorKind(httpError('AUTH_TERMS_AGREEMENT_REQUIRED'))).toBe(
      'consentRequired',
    );
  });

  it('코드가 없거나 모르는 코드, ApiError 가 아닌 실패는 unknown 이다', () => {
    expect(toSaveErrorKind(httpError(null))).toBe('unknown');
    expect(toSaveErrorKind(httpError('SOMETHING_NEW'))).toBe('unknown');
    expect(toSaveErrorKind(new Error('끊김'))).toBe('unknown');
  });
});

describe('pollingItemIds', () => {
  it('정리 전 · 정리 중 카드만 고른다', () => {
    expect(
      pollingItemIds([
        { ...card, itemId: 1, chip: 'PENDING' },
        { ...card, itemId: 2, chip: 'PROCESSING' },
        { ...card, itemId: 3, chip: 'FAILED' },
        { ...card, itemId: 4, chip: null },
      ]),
    ).toEqual([1, 2]);
  });

  it('한 번에 50개까지만 보낸다', () => {
    const cards = Array.from({ length: 60 }, (_, index) => ({
      ...card,
      itemId: index + 1,
    }));
    expect(pollingItemIds(cards)).toHaveLength(50);
  });
});
