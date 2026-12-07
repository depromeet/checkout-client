// 잡으려는 실패: 서버 에러 코드를 다른 화면 상태로 잘못 나누는 것, 더 바뀌지 않을 카드까지 5초마다 확인하는 것,
// 저장 · 정리 상태 확인 결과를 목록에 잘못 넣는 것(중복 · 다른 쪽에 붙음 · 끝난 카드가 남음 · 미분류 목록을 안 다시 받음),
// 같은 상태 확인 응답을 두 번 반영해 정리 완료를 두 번 알리거나 미분류 목록을 또 받는 것,
// 한도가 다시 채워지기 전에 다시 받거나 이미 지난 시각에 음수로 기다리는 것
import { describe, expect, it } from 'vitest';

import { getImportItemsSchema } from '@/features/import/api/get-import-items.schema';
import { getImportStatusSchema } from '@/features/import/api/get-import-status.schema';
import {
  type ImportCard,
  importCardSchema,
} from '@/features/import/api/import-card.schema';
import {
  LIMIT_RESET_DELAY_MS,
  msUntilReset,
  pollingItemIds,
  prependToPages,
  removeFromPages,
  replaceInPages,
  statusChanges,
  toSaveErrorKind,
} from '@/features/import/utils';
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

// ── 목록 캐시 계산 ─────────────────────────────────────

const page = (cards: ImportCard[], nextCursor: string | null = null) =>
  getImportItemsSchema.parse({ items: cards, nextCursor });

const cardOf = (itemId: number, chip: ImportCard['chip'] = 'PENDING') => ({
  ...card,
  itemId,
  chip,
});

const idsOf = (pages: ReturnType<typeof page>[]) =>
  pages.map((each) => each.items.map((item) => item.itemId));

describe('prependToPages', () => {
  it('새로 저장한 카드를 첫 쪽 맨 위에만 붙인다', () => {
    const pages = [page([cardOf(1), cardOf(2)], 'next'), page([cardOf(3)])];
    expect(idsOf(prependToPages(pages, cardOf(100)))).toEqual([
      [100, 1, 2],
      [3],
    ]);
  });

  it('같은 ID 가 이미 있으면 그 자리에서 빼고 맨 위로 올린다', () => {
    const pages = [page([cardOf(1), cardOf(2)], 'next'), page([cardOf(3)])];
    expect(idsOf(prependToPages(pages, cardOf(3)))).toEqual([[3, 1, 2], []]);
  });

  it('다음 쪽 커서는 그대로 둔다', () => {
    const pages = [page([cardOf(1)], 'next')];
    expect(prependToPages(pages, cardOf(100))[0]).toHaveProperty(
      'nextCursor',
      'next',
    );
  });
});

describe('replaceInPages', () => {
  it('같은 ID 의 카드만 받은 카드로 바꿔 끼운다', () => {
    const pages = [page([cardOf(1), cardOf(2)]), page([cardOf(3)])];
    const result = replaceInPages(pages, [
      cardOf(2, 'PROCESSING'),
      cardOf(3, 'FAILED'),
    ]);
    expect(result.map((each) => each.items.map((item) => item.chip))).toEqual([
      ['PENDING', 'PROCESSING'],
      ['FAILED'],
    ]);
  });

  it('목록에 없는 카드는 더하지 않는다', () => {
    const pages = [page([cardOf(1)])];
    expect(idsOf(replaceInPages(pages, [cardOf(99, 'PROCESSING')]))).toEqual([
      [1],
    ]);
  });
});

describe('removeFromPages', () => {
  it('끝난 카드를 모든 쪽에서 뺀다', () => {
    const pages = [page([cardOf(1), cardOf(2)]), page([cardOf(3)])];
    expect(idsOf(removeFromPages(pages, [2, 3]))).toEqual([[1], []]);
  });
});

describe('statusChanges', () => {
  const statusOf = (items: ImportCard[], completedItemIds: number[]) =>
    getImportStatusSchema.parse({ items, completedItemIds });

  it('목록에 있던 카드가 끝나면 알릴 카드로 고른다', () => {
    const list = [cardOf(1, 'PROCESSING'), cardOf(2, 'PENDING')];
    expect(
      statusChanges(list, statusOf([cardOf(2, 'PROCESSING')], [1]))
        .completedItemIds,
    ).toEqual([1]);
  });

  it('같은 응답을 두 번 반영해도 이미 목록에서 빠진 카드는 다시 알리지 않는다', () => {
    const afterFirst = [cardOf(2, 'PROCESSING')];
    expect(
      statusChanges(afterFirst, statusOf([cardOf(2, 'PROCESSING')], [1]))
        .completedItemIds,
    ).toEqual([]);
  });

  it('칩이 있던 카드가 칩 없이 오면(정리가 끝난 미분류) 미분류 목록을 다시 받는다', () => {
    const list = [cardOf(1, 'PROCESSING'), cardOf(2, 'PENDING')];
    expect(
      statusChanges(
        list,
        statusOf([cardOf(1, 'PROCESSING'), cardOf(2, null)], []),
      ).refetchUnclassified,
    ).toBe(true);
  });

  it('이미 칩 없이 목록에 넣은 카드가 다시 오면 미분류 목록을 또 받지 않는다', () => {
    const list = [cardOf(2, null)];
    expect(
      statusChanges(list, statusOf([cardOf(2, null)], [])).refetchUnclassified,
    ).toBe(false);
  });

  it('정리 전 · 정리 중 · 실패 카드와 끝나 빠진 카드만 있으면 미분류 목록을 다시 받지 않는다', () => {
    const list = [cardOf(1, 'PENDING'), cardOf(2, 'PROCESSING'), cardOf(3)];
    expect(
      statusChanges(
        list,
        statusOf([cardOf(1, 'PENDING'), cardOf(2, 'FAILED')], [3]),
      ).refetchUnclassified,
    ).toBe(false);
  });
});

describe('msUntilReset', () => {
  const resetAt = '2026-12-12T15:00:00Z';
  const resetMs = Date.parse(resetAt);

  it('다시 채워지기 전이면 남은 시간에 더 기다리는 시간을 더한다', () => {
    expect(msUntilReset(resetAt, resetMs - 60_000)).toBe(
      60_000 + LIMIT_RESET_DELAY_MS,
    );
  });

  it('다시 채워지는 시각이 이미 지났으면 더 기다리는 시간만 기다린다', () => {
    expect(msUntilReset(resetAt, resetMs + 60_000)).toBe(LIMIT_RESET_DELAY_MS);
  });
});
