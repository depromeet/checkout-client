// 잡으려는 실패: 서버 에러 코드를 다른 화면 상태로 잘못 나누는 것, 이미 담은 링크가 정리 중인데 상세로 보내거나 메모로 분류 중 · 정리 실패인데 목록으로 보내는 것,
// 한도가 다시 채워지기 전에 다시 받거나 이미 지난 시각에 음수로 기다리는 것,
// 남은 저장 횟수의 강조 · 끄기 경계(4 → 3, 1 → 0)를 어긋나게 잡는 것,
// 메모 글자 수를 서버와 다르게 세거나 [담기]를 꺼 둘 때 켜는 것,
// 글이 섞인 링크를 잘못된 링크로 막거나 http(s) 가 없는 글을 통과시키는 것, 2,048자 경계를 어긋나게 잡는 것,
// 여러 장 담기의 비율을 다 끝나기 전에 100% 로 올리는 것, 주소의 이상한 값을 뺀 장수로 읽는 것, 다른 담기를 진행으로 보는 것,
// 다시 보내도 안 될 실패를 다시 보내는 것, 같은 이미지를 두 장으로 세거나 순서를 바꾸는 것, 이미지 한도 대신 링크 한도를 보이는 것,
// 서버가 한 번에 받는 장수보다 많이 담게 두거나, 이미지를 끈 서버의 0 을 장수로 읽는 것
import { describe, expect, it } from 'vitest';

import { importBatchSchema } from '@/features/import/api/import-batch.schema';
import {
  batchPercent,
  hasBatchProgressed,
  isOrganizingCard,
  isSaveDisabled,
  isTemporaryFailure,
  maxImagesAtOnce,
  memoLength,
  saveCountLabel,
  saveLimitStatus,
  toSaveErrorKind,
  uniqueImages,
  urlInputError,
  weeklyLimitOf,
  withoutRejected,
} from '@/features/import/utils';
import { ApiError } from '@/lib/api/api-error';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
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

describe('isOrganizingCard', () => {
  it.each([
    ['정리 전', 'PENDING', false, true],
    ['정리 중', 'PROCESSING', false, true],
    ['메모로 분류 중', 'PROCESSING', true, false],
    ['정리 실패', 'FAILED', false, false],
    ['정리 완료', null, false, false],
  ] as const)('%s', (_name, chip, reclassifying, expected) => {
    expect(isOrganizingCard({ chip, reclassifying })).toBe(expected);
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

  it('4개 남으면 강조하지 않고, 3개 이하부터 강조한다', () => {
    expect(saveLimitStatus(save(16))).toEqual({
      emphasized: false,
      exhausted: false,
    });
    expect(saveLimitStatus(save(17)).emphasized).toBe(true);
    expect(saveLimitStatus(save(19))).toEqual({
      emphasized: true,
      exhausted: false,
    });
  });

  it('다 쓰면 강조한 채 입력을 끈다', () => {
    expect(saveLimitStatus(save(20))).toEqual({
      emphasized: true,
      exhausted: true,
    });
  });

  it('쓴 횟수가 한도를 넘어도 입력을 끈다', () => {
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

describe('batchPercent', () => {
  it('하나라도 남았으면 100 이 되지 않는다', () => {
    expect(batchPercent({ finishedCount: 499, totalCount: 500 })).toBe(99);
    expect(batchPercent({ finishedCount: 500, totalCount: 500 })).toBe(100);
  });

  it('나누어떨어지는 비율이 소수 오차로 1 낮아지지 않는다', () => {
    expect(batchPercent({ finishedCount: 57, totalCount: 100 })).toBe(57);
    expect(batchPercent({ finishedCount: 29, totalCount: 50 })).toBe(58);
  });

  it('담은 것이 없으면 0 이다', () => {
    expect(batchPercent({ finishedCount: 0, totalCount: 0 })).toBe(0);
  });
});

describe('uniqueImages', () => {
  it('원본이 같은 이미지는 한 장만 남기고 고른 순서를 지킨다', () => {
    const [b, a] = ['b', 'a'].map((name) => ({
      image: new Blob([name]),
      originalHash: name,
    }));
    expect(
      uniqueImages([b, a, b]).map(({ originalHash }) => originalHash),
    ).toEqual(['b', 'a']);
  });
});

describe('withoutRejected', () => {
  it('담을 수 없는 것만 빼고 고른 순서와 뺀 장수를 준다', () => {
    const ready = (originalHash: string) => ({
      kind: 'ready' as const,
      image: new Blob([originalHash]),
      originalHash,
    });
    const { images, rejectedCount } = withoutRejected([
      ready('b'),
      { kind: 'rejected', reason: 'gif' },
      ready('a'),
      { kind: 'rejected', reason: 'unreadable' },
    ]);
    expect(images.map(({ originalHash }) => originalHash)).toEqual(['b', 'a']);
    expect(rejectedCount).toBe(2);
  });
});

describe('hasBatchProgressed', () => {
  const batch = importBatchSchema.parse({
    batchId: 7,
    type: 'IMAGE',
    status: 'PROCESSING',
    totalCount: 4,
    finishedCount: 1,
    failedCount: 0,
    attentionCount: 0,
    createdAt: '2026-12-28T03:00:00Z',
  });

  it('같은 담기의 정리가 더 끝났을 때만 참이다', () => {
    expect(hasBatchProgressed(batch, { ...batch, finishedCount: 2 })).toBe(
      true,
    );
    expect(hasBatchProgressed(batch, batch)).toBe(false);
  });

  it('처음 받았거나 다른 담기로 바뀌었으면 거짓이다', () => {
    expect(hasBatchProgressed(null, batch)).toBe(false);
    expect(
      hasBatchProgressed(batch, { ...batch, batchId: 8, finishedCount: 2 }),
    ).toBe(false);
  });
});

describe('isTemporaryFailure', () => {
  const failure = (
    kind: 'http' | 'network' | 'timeout',
    status: number | null,
  ) => new ApiError({ kind, message: '', url: '', status, code: null });

  it('연결이 끊겼거나 서버 오류면 다시 보낼 수 있다', () => {
    expect(isTemporaryFailure(failure('network', null))).toBe(true);
    expect(isTemporaryFailure(failure('timeout', null))).toBe(true);
    expect(isTemporaryFailure(failure('http', 503))).toBe(true);
  });

  it('요청이 거절된 것은 다시 보내지 않는다', () => {
    expect(isTemporaryFailure(failure('http', 403))).toBe(false);
    expect(isTemporaryFailure(failure('http', 429))).toBe(false);
    expect(isTemporaryFailure(new Error('실패'))).toBe(false);
  });
});

describe('weeklyLimitOf', () => {
  const count = (used: number) => ({
    used,
    limit: 500,
    resetAt: '2027-01-04T00:00:00+09:00',
  });
  const limits = getImportLimitsSchema.parse({
    save: count(0),
    retry: count(0),
    reclassify: count(0),
    saveByType: { link: count(1), image: count(2) },
  });

  it('담은 종류의 한도를 준다', () => {
    expect(weeklyLimitOf(limits, 'LINK')).toHaveProperty('used', 1);
    expect(weeklyLimitOf(limits, 'IMAGE')).toHaveProperty('used', 2);
  });

  it('서버가 종류별 한도를 주지 않으면 null 이다', () => {
    expect(weeklyLimitOf({ ...limits, saveByType: null }, 'IMAGE')).toBeNull();
  });
});

describe('maxImagesAtOnce', () => {
  const limitsOf = (used: number, imageBatchMax?: number) => {
    const count = { used, limit: 50, resetAt: '2027-01-04T00:00:00+09:00' };
    return getImportLimitsSchema.parse({
      save: count,
      retry: count,
      reclassify: count,
      saveByType: { link: count, image: count },
      imageBatchMax,
    });
  };

  it.each([
    ['남은 개수가 넉넉하면 한 번 최대 장수', limitsOf(0, 20), 20],
    ['남은 개수가 더 적으면 남은 개수', limitsOf(45, 20), 5],
    ['다 썼으면 0', limitsOf(50, 20), 0],
    ['최대 장수를 주지 않는 서버면 남은 개수', limitsOf(0), 50],
    ['이미지를 끈 서버의 0 은 장수로 보지 않는다', limitsOf(0, 0), 50],
    [
      '종류별 한도를 주지 않는 서버면 최대 장수',
      { ...limitsOf(0, 20), saveByType: null },
      20,
    ],
    ['둘 다 모르면 null', { ...limitsOf(0), saveByType: null }, null],
  ])('%s', (_, limits, max) => {
    expect(maxImagesAtOnce(limits)).toBe(max);
  });
});
