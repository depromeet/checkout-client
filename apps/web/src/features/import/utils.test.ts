// 잡으려는 실패: 서버 에러 코드를 다른 화면 상태로 잘못 나누는 것, 더 바뀌지 않을 카드까지 5초마다 확인하는 것,
// 저장 · 정리 상태 확인 결과를 목록에 잘못 넣는 것(중복 · 다른 쪽에 붙음 · 끝난 카드가 남음 · 미분류 목록을 안 다시 받음),
// 같은 상태 확인 응답을 두 번 반영해 정리 완료를 두 번 알리거나 미분류 목록을 또 받는 것,
// 한도가 다시 채워지기 전에 다시 받거나 이미 지난 시각에 음수로 기다리는 것,
// 정리 시작 시점을 경계(1분 · 1시간 · 하루)에서 잘못 내리는 것, 원문 접근 제한에 [다시 정리]를 보이거나 다시 정리할 수 없는 카드에서 누를 수 있게 하는 것,
// 카드 아래 줄에서 재분류 문구보다 링크만 안내를 먼저 보이는 것,
// 남은 저장 횟수의 강조 · 끄기 경계(4 → 3, 1 → 0)를 어긋나게 잡는 것,
// 메모 글자 수를 서버와 다르게 세거나 [링크 담기]를 켜 둘 때 켜는 것,
// 글이 섞인 링크를 잘못된 링크로 막거나 http(s) 가 없는 글을 통과시키는 것, 2,048자 경계를 어긋나게 잡는 것,
// 정리 전 · 정리 중 카드가 상세로 가는 것, 저장 직후 빠른 확인(10초 · 1초)의 경계를 어긋나게 잡는 것, [다시 정리]를 보내는 동안 실패 안내를 남기는 것,
// 정리에 실패해 기타가 된 저장물에 정리 완료를 알리거나, 메모로 카테고리가 정해진 정리 실패를 알리지 않는 것,
// 상태 확인이 준 탭 개수를 첫 쪽이 아닌 곳에 넣거나 이어 받은 쪽(개수 없음)에서 읽는 것
import { describe, expect, it } from 'vitest';

import { getImportStatusSchema } from '@/features/import/api/get-import-status.schema';
import {
  announcesCompletion,
  cardStatusRow,
  countsOf,
  failNotice,
  formatRequestedAgo,
  isSaveDisabled,
  memoLength,
  opensDetail,
  pollingItemIds,
  STATUS_POLL_INTERVAL_MS,
  statusPollInterval,
  FAST_STATUS_POLL_INTERVAL_MS,
  prependToPages,
  saveCountLabel,
  saveLimitStatus,
  statusChanges,
  toSaveErrorKind,
  urlInputError,
  withCounts,
} from '@/features/import/utils';
import { ApiError } from '@/lib/api/api-error';
import { getImportItemsSchema } from '@/lib/api/get-import-items.schema';
import {
  type ImportCard,
  importCardSchema,
} from '@/lib/api/import-card.schema';
import { removeFromPages, replaceInPages } from '@/lib/query/import-cache';
import { LIMIT_RESET_DELAY_MS, msUntilReset } from '@/lib/query/item-queries';
import { URL_MAX_LENGTH } from '@/lib/safe-url';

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
  inCollection: false,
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

describe('opensDetail', () => {
  it('정리 실패 · 칩 없는 카드만 상세로 간다', () => {
    expect(opensDetail('FAILED')).toBe(true);
    expect(opensDetail(null)).toBe(true);
    expect(opensDetail('PENDING')).toBe(false);
    expect(opensDetail('PROCESSING')).toBe(false);
  });
});

describe('statusPollInterval', () => {
  const SAVED_AT = Date.parse('2026-12-12T03:00:00Z');

  it('저장한 뒤 10초 안은 1초마다, 그 뒤는 5초마다 확인한다', () => {
    expect(statusPollInterval(SAVED_AT, SAVED_AT + 9_999)).toBe(
      FAST_STATUS_POLL_INTERVAL_MS,
    );
    expect(statusPollInterval(SAVED_AT, SAVED_AT + 10_000)).toBe(
      STATUS_POLL_INTERVAL_MS,
    );
  });

  it('저장한 적이 없으면 5초마다 확인한다', () => {
    expect(statusPollInterval(null, SAVED_AT)).toBe(STATUS_POLL_INTERVAL_MS);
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

  it('재분류 중인 카드는 정리 실패 · 칩 없음이어도 고른다', () => {
    expect(
      pollingItemIds([
        { ...card, itemId: 3, chip: 'FAILED', reclassifying: true },
        { ...card, itemId: 4, chip: null, reclassifying: true },
      ]),
    ).toEqual([3, 4]);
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
  getImportItemsSchema.parse({ counts: null, items: cards, nextCursor });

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

describe('withCounts · countsOf', () => {
  const counts = { all: 6, unclassified: 5 };

  it('받은 개수를 첫 쪽에만 넣고 카드는 그대로 둔다', () => {
    const pages = [page([cardOf(1)], 'next'), page([cardOf(2)])];
    const next = withCounts(pages, counts);
    expect(next.map((each) => each.counts)).toEqual([counts, null]);
    expect(idsOf(next)).toEqual([[1], [2]]);
  });

  it('탭 개수는 첫 쪽에서 읽고, 쪽이 없으면 null', () => {
    const pages = withCounts([page([cardOf(1)], 'next'), page([])], counts);
    expect(countsOf(pages)).toEqual(counts);
    expect(countsOf([])).toBeNull();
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
    getImportStatusSchema.parse({ items, completedItemIds, counts: null });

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

describe('announcesCompletion', () => {
  const ETC = { code: 'ETC', name: '기타' } as const;
  const PLACE = { code: 'PLACE', name: '맛집·장소' } as const;

  it.each([
    ['정리 완료', 'DONE', PLACE, true],
    ['정리 완료 · 기타', 'DONE', ETC, true],
    ['정리 실패 · 기타', 'FAILED', ETC, false],
    ['정리 실패 · 메모로 정해진 카테고리', 'FAILED', PLACE, true],
  ] as const)('%s', (_name, processStatus, category, expected) => {
    expect(announcesCompletion({ processStatus, category })).toBe(expected);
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

describe('formatRequestedAgo', () => {
  const requestedAt = '2026-12-12T03:00:00Z';
  const after = (ms: number) => Date.parse(requestedAt) + ms;
  const SECOND = 1_000;
  const MINUTE = 60 * SECOND;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  it('1분이 안 됐으면 방금 전이다', () => {
    expect(formatRequestedAgo(requestedAt, after(0))).toBe('방금 전');
    expect(formatRequestedAgo(requestedAt, after(59 * SECOND))).toBe('방금 전');
  });

  it('1시간이 안 됐으면 분 단위로 내린다', () => {
    expect(formatRequestedAgo(requestedAt, after(MINUTE))).toBe('1분 전');
    expect(
      formatRequestedAgo(requestedAt, after(3 * MINUTE + 59 * SECOND)),
    ).toBe('3분 전');
    expect(formatRequestedAgo(requestedAt, after(59 * MINUTE))).toBe('59분 전');
  });

  it('하루가 안 됐으면 시간, 넘으면 일 단위다', () => {
    expect(formatRequestedAgo(requestedAt, after(HOUR))).toBe('1시간 전');
    expect(formatRequestedAgo(requestedAt, after(23 * HOUR))).toBe('23시간 전');
    expect(formatRequestedAgo(requestedAt, after(DAY))).toBe('1일 전');
    expect(formatRequestedAgo(requestedAt, after(40 * DAY))).toBe('40일 전');
  });

  it('서버와 시계가 어긋나 미래 시각이 오면 방금 전이다', () => {
    expect(formatRequestedAgo(requestedAt, after(-5 * MINUTE))).toBe('방금 전');
  });
});

describe('failNotice', () => {
  const failed = { ...card, chip: 'FAILED' as const };

  it('일시적 오류는 다시 정리 한도가 남았으면 누를 수 있고, 아니면 보이기만 한다', () => {
    expect(
      failNotice({ ...failed, failReason: 'TEMPORARY', retryable: true }),
    ).toEqual({
      message: '일시적인 오류로 정리하지 못했어요.',
      retry: 'enabled',
    });
    expect(
      failNotice({ ...failed, failReason: 'TEMPORARY', retryable: false }),
    ).toEqual({
      message: '일시적인 오류로 정리하지 못했어요.',
      retry: 'disabled',
    });
  });

  it('원문 접근 제한에는 [다시 정리]가 없다', () => {
    expect(
      failNotice({ ...failed, failReason: 'ACCESS_DENIED', retryable: false }),
    ).toEqual({ message: '원문에 접근할 수 없어요.', retry: 'hidden' });
  });

  it('하루 한도 초과는 실패한 날이면 보이기만 하고, 다음 날 한도가 남았으면 누를 수 있다', () => {
    expect(
      failNotice({ ...failed, failReason: 'DAILY_LIMIT', retryable: false }),
    ).toEqual({ message: '오늘의 정리 한도를 초과했어요', retry: 'disabled' });
    expect(
      failNotice({ ...failed, failReason: 'DAILY_LIMIT', retryable: true }),
    ).toEqual({ message: '오늘의 정리 한도를 초과했어요', retry: 'enabled' });
  });

  it('정리 실패가 아니면 안내가 없다', () => {
    expect(failNotice({ ...card, chip: 'PENDING' })).toBeNull();
    expect(failNotice({ ...card, chip: 'PROCESSING' })).toBeNull();
    expect(failNotice({ ...card, chip: null })).toBeNull();
  });
});

describe('cardStatusRow', () => {
  it('재분류 중이면 링크만 저장된 카드라도 재분류 문구를 보인다', () => {
    expect(
      cardStatusRow(
        {
          ...card,
          chip: 'PROCESSING',
          reclassifying: true,
          memoNeeded: true,
        },
        false,
      ),
    ).toEqual({ kind: 'reclassifying', message: '카테고리 분류 중' });
  });

  it('정리 실패면 실패 안내와 [다시 정리] 상태를 보인다', () => {
    expect(
      cardStatusRow(
        {
          ...card,
          chip: 'FAILED',
          failReason: 'TEMPORARY',
          retryable: true,
        },
        false,
      ),
    ).toEqual({
      kind: 'failed',
      message: '일시적인 오류로 정리하지 못했어요.',
      retry: 'enabled',
    });
  });

  it('링크만 저장되고 메모가 없으면 링크만 안내를 보인다', () => {
    expect(
      cardStatusRow({ ...card, chip: null, memoNeeded: true }, false),
    ).toEqual({
      kind: 'memoNeeded',
      message: '링크만 저장된 자료예요. 메모를 입력해주세요.',
    });
  });

  it('[다시 정리]를 보내는 동안은 실패 안내도 분류 중 문구도 없이 아래 줄이 없다', () => {
    expect(
      cardStatusRow(
        { ...card, chip: 'FAILED', failReason: 'TEMPORARY', retryable: true },
        true,
      ),
    ).toBeNull();
  });

  it('정리 전 · 정리 중 · 칩 없는 카드는 아래 줄이 없다', () => {
    expect(cardStatusRow({ ...card, chip: 'PENDING' }, false)).toBeNull();
    expect(cardStatusRow({ ...card, chip: 'PROCESSING' }, false)).toBeNull();
    expect(cardStatusRow({ ...card, chip: null }, false)).toBeNull();
  });
});

describe('saveLimitStatus', () => {
  const save = (used: number) => ({
    used,
    limit: 20,
    resetAt: '2026-12-12T15:00:00Z',
  });

  it('컬렉션 시트 문구는 남은 수만 보이고, 한도를 넘겨 써도 음수가 되지 않는다', () => {
    expect(saveCountLabel(save(0))).toBe('남은 개수 20');
    expect(saveCountLabel(save(21))).toBe('남은 개수 0');
  });

  it('남은 횟수를 "남은 횟수 N/20"으로 보인다', () => {
    expect(saveLimitStatus(save(0)).label).toBe('남은 횟수 20/20');
    expect(saveLimitStatus(save(17)).label).toBe('남은 횟수 3/20');
  });

  it('4개 남으면 강조하지 않고, 3개 이하부터 강조한다', () => {
    expect(saveLimitStatus(save(16))).toEqual({
      label: '남은 횟수 4/20',
      emphasized: false,
      exhausted: false,
    });
    expect(saveLimitStatus(save(17)).emphasized).toBe(true);
    expect(saveLimitStatus(save(19))).toEqual({
      label: '남은 횟수 1/20',
      emphasized: true,
      exhausted: false,
    });
  });

  it('다 쓰면 강조한 채 입력을 끈다', () => {
    expect(saveLimitStatus(save(20))).toEqual({
      label: '남은 횟수 0/20',
      emphasized: true,
      exhausted: true,
    });
  });

  it('쓴 횟수가 한도를 넘어도 0으로 보인다', () => {
    expect(saveLimitStatus(save(21)).label).toBe('남은 횟수 0/20');
    expect(saveLimitStatus(save(21)).exhausted).toBe(true);
  });
});

describe('memoLength', () => {
  it('서버처럼 앞뒤 공백을 빼고 센다', () => {
    expect(memoLength('  주말에 볼 것  ')).toBe(7);
    expect(memoLength('   ')).toBe(0);
  });
});

describe('isSaveDisabled', () => {
  const url = 'https://brunch.co.kr/@example/123';

  it('링크가 있고 메모가 200자 이하이고 한도가 남았으면 켠다', () => {
    expect(isSaveDisabled(url, '', false)).toBe(false);
    expect(isSaveDisabled(url, 'a'.repeat(200), false)).toBe(false);
  });

  it('링크가 비었거나 공백뿐이면 끈다', () => {
    expect(isSaveDisabled('', '', false)).toBe(true);
    expect(isSaveDisabled('   ', '메모', false)).toBe(true);
  });

  it('메모가 200자를 넘으면 끈다 — 앞뒤 공백은 세지 않는다', () => {
    expect(isSaveDisabled(url, 'a'.repeat(201), false)).toBe(true);
    expect(isSaveDisabled(url, ` ${'a'.repeat(200)} `, false)).toBe(false);
  });

  it('하루 한도를 다 썼으면 끈다', () => {
    expect(isSaveDisabled(url, '', true)).toBe(true);
  });
});

describe('urlInputError', () => {
  it('http · https 로 시작하는 링크면 통과시킨다', () => {
    expect(urlInputError('https://brunch.co.kr/@example/123')).toBeNull();
    expect(urlInputError('http://example.com')).toBeNull();
  });

  it('대문자로 시작해도 통과시킨다 — iOS 키보드가 첫 글자를 대문자로 바꾼다', () => {
    expect(urlInputError('Https://example.com')).toBeNull();
  });

  it('글이 섞여 있어도 링크가 있으면 통과시킨다 — 서버가 링크만 뽑는다', () => {
    expect(
      urlInputError('이거 나중에 보기 https://youtu.be/abc123?t=90'),
    ).toBeNull();
  });

  it('비었으면 보지 않는다', () => {
    expect(urlInputError('')).toBeNull();
    expect(urlInputError('   ')).toBeNull();
  });

  it('http(s):// 로 시작하는 주소가 없으면 잘못된 링크다', () => {
    expect(urlInputError('http??')).toBe('invalidUrl');
    expect(urlInputError('brunch.co.kr/@example')).toBe('invalidUrl');
    expect(urlInputError('https://')).toBe('invalidUrl');
  });

  it('뽑은 링크가 2,048자를 넘으면 너무 긴 링크다 — 앞뒤 글은 세지 않는다', () => {
    const atLimit = `https://a.com/${'a'.repeat(URL_MAX_LENGTH - 14)}`;
    expect(atLimit).toHaveLength(URL_MAX_LENGTH);
    expect(urlInputError(`메모 ${atLimit} 끝`)).toBeNull();
    expect(urlInputError(`${atLimit}a`)).toBe('urlTooLong');
  });
});
