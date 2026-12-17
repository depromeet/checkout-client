// 잡으려는 실패:
// - 공유받은 글에 섞인 링크를 못 찾거나, 링크 없는 공유를 서버로 보낸다
// - 열 때 막힌 이유(로그인 · 가입 · 동의 · 한도)를 엉뚱한 순서로 보여, 메모를 다 쓴 뒤에야 막힌 걸 안다
// - 저장 실패 코드를 다른 상태로 보낸다(동의 철회를 저장 실패로, 세션 끝을 다시 시도로)
// - 저장 중 · 끝난 뒤 늦게 온 사건이 상태를 되돌리거나, 실패한 뒤 다시 담을 수 없다
// - 이미 담은 링크에 쓴 메모가 버려졌는지 잘못 알린다
import { describe, expect, it } from 'vitest';

import { dailyLimitSchema } from '@/features/share/api/daily-limit.schema';
import { myInfoSchema } from '@/features/share/api/get-my-info.schema';
import { saveItemSchema } from '@/features/share/api/save-item.schema';
import {
  agreementBlockOf,
  INITIAL_SHARE_STATE,
  type OpenCheck,
  openedState,
  pickSharedLink,
  shareReducer,
  type ShareState,
  toSaveErrorKind,
} from '@/features/share/utils';
import { ApiError } from '@/lib/api/api-error';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';

const LINK = pickSharedLink({ url: 'https://www.instagram.com/p/abc/' });

function limit(used: number) {
  return dailyLimitSchema.parse({
    used,
    limit: 20,
    resetAt: '2026-12-17T15:00:00Z',
  });
}

function me(termsAgreementRequired: boolean, aiTransferAgreed: boolean) {
  return myInfoSchema.parse({ termsAgreementRequired, aiTransferAgreed });
}

function check(overrides: Partial<OpenCheck>): OpenCheck {
  return {
    link: LINK,
    sessionEnded: false,
    me: me(false, true),
    saveLimit: limit(3),
    ...overrides,
  };
}

function saveResult(alreadySaved: boolean) {
  return saveItemSchema.parse({
    alreadySaved,
    item: {
      itemId: 41,
      originalUrl: 'https://www.instagram.com/p/abc/',
      title: null,
      savedAt: '2026-12-17T03:00:00Z',
      inCollection: false,
    },
    saveLimit: { used: 4, limit: 20, resetAt: '2026-12-17T15:00:00Z' },
  });
}

function httpError(status: number, code: string) {
  return ApiError.fromResponse(status, { code, message: '' }, '/items');
}

const READY = openedState(check({}));

function savingWith(memo: string): ShareState {
  return shareReducer(READY, { type: 'saveRequested', memo });
}

describe('pickSharedLink', () => {
  it('주소가 오면 그 주소를 보내고 사이트 주소를 뽑는다', () => {
    expect(pickSharedLink({ url: 'https://youtu.be/abc?t=90' })).toEqual({
      value: 'https://youtu.be/abc?t=90',
      link: 'https://youtu.be/abc?t=90',
      host: 'youtu.be',
    });
  });

  it('주소 없이 글만 오면 글을 통째로 보내고, 보여 줄 링크는 첫 링크다', () => {
    expect(
      pickSharedLink({
        text: '주말에 볼 영상 https://youtu.be/abc 그리고 https://b.com',
      }),
    ).toEqual({
      value: '주말에 볼 영상 https://youtu.be/abc 그리고 https://b.com',
      link: 'https://youtu.be/abc',
      host: 'youtu.be',
    });
  });

  it('주소가 링크가 아니면 함께 온 글에서 찾는다', () => {
    expect(
      pickSharedLink({ url: 'file:///tmp/a.png', text: 'https://a.com/x' }),
    ).toMatchObject({ value: 'https://a.com/x' });
  });

  it('링크가 없으면 null — 서버를 부르지 않는다', () => {
    expect(pickSharedLink({ text: '장보기 목록' })).toBeNull();
    expect(pickSharedLink({})).toBeNull();
  });

  it('사이트 주소는 계정 부분을 떼고 소문자로 보인다', () => {
    expect(
      pickSharedLink({ url: 'HTTPS://user:pw@Example.COM/path' }),
    ).toMatchObject({ host: 'example.com' });
  });
});

describe('openedState', () => {
  it('링크가 없으면 세션과 상관없이 링크 없음이다', () => {
    expect(openedState(check({ link: null, sessionEnded: true }))).toEqual({
      kind: 'noLink',
    });
  });

  it('세션이 끝났으면 가입 · 동의보다 로그인 필요가 먼저다', () => {
    expect(
      openedState(check({ sessionEnded: true, me: me(true, false) })),
    ).toEqual({ kind: 'blocked', reason: 'signedOut' });
  });

  it('약관 동의가 남았으면 동의 철회보다 가입이 먼저다', () => {
    expect(openedState(check({ me: me(true, false) }))).toEqual({
      kind: 'blocked',
      reason: 'signupRequired',
    });
  });

  it('외부 AI 전송 동의를 철회했으면 한도보다 동의가 먼저다', () => {
    expect(
      openedState(check({ me: me(false, false), saveLimit: limit(20) })),
    ).toEqual({ kind: 'blocked', reason: 'consentRequired' });
  });

  it('한도를 다 썼으면 입력을 끈 담기 영역이다', () => {
    expect(openedState(check({ saveLimit: limit(20) }))).toMatchObject({
      kind: 'limitReached',
    });
  });

  it('내 정보 · 한도를 못 받아도 담기 영역을 연다 — 저장할 때 서버가 판정한다', () => {
    expect(openedState(check({ me: null, saveLimit: null }))).toEqual({
      kind: 'ready',
      form: { link: LINK, saveLimit: null },
      failure: null,
    });
  });
});

describe('toSaveErrorKind', () => {
  it('서버 에러 코드를 화면 상태로 나눈다', () => {
    expect(toSaveErrorKind(httpError(400, 'ITEM_INVALID_URL'))).toBe(
      'invalidUrl',
    );
    expect(toSaveErrorKind(httpError(429, 'ITEM_SAVE_LIMIT_EXCEEDED'))).toBe(
      'limitExceeded',
    );
    expect(
      toSaveErrorKind(httpError(403, 'AUTH_TERMS_AGREEMENT_REQUIRED')),
    ).toBe('agreementRequired');
  });

  it('앱 세션이 끝났으면 로그인 필요다', () => {
    expect(toSaveErrorKind(new AppSessionEndedError('rejected'))).toBe(
      'signedOut',
    );
  });

  it('연결 끊김 · 모르는 코드는 다시 담을 수 있는 실패다', () => {
    expect(
      toSaveErrorKind(ApiError.fromNetwork(new Error(), '/items', false)),
    ).toBe('unknown');
    expect(toSaveErrorKind(httpError(500, 'INTERNAL_ERROR'))).toBe('unknown');
  });
});

describe('agreementBlockOf', () => {
  it('403 뒤 내 정보에 약관 동의가 남았으면 가입, 아니면 동의 철회다', () => {
    expect(agreementBlockOf(me(true, false))).toBe('signupRequired');
    expect(agreementBlockOf(me(false, false))).toBe('consentRequired');
    expect(agreementBlockOf(null)).toBe('consentRequired');
  });
});

describe('shareReducer', () => {
  it('확인 중일 때만 열린 결과를 받는다 — 늦게 온 결과가 담기 영역을 덮지 않는다', () => {
    const opened = shareReducer(INITIAL_SHARE_STATE, {
      type: 'opened',
      check: check({}),
    });
    expect(opened).toEqual(READY);
    expect(
      shareReducer(opened, {
        type: 'opened',
        check: check({ sessionEnded: true }),
      }),
    ).toBe(opened);
  });

  it('저장 중에 다시 눌러도 저장 요청은 하나다', () => {
    const saving = savingWith('');
    expect(shareReducer(saving, { type: 'saveRequested', memo: '' })).toBe(
      saving,
    );
  });

  it('새로 담았으면 담음, 이미 담은 링크면 이미 담음이다', () => {
    expect(
      shareReducer(savingWith(''), {
        type: 'saveSucceeded',
        result: saveResult(false),
      }),
    ).toMatchObject({ kind: 'saved' });
    expect(
      shareReducer(savingWith('  '), {
        type: 'saveSucceeded',
        result: saveResult(true),
      }),
    ).toMatchObject({ kind: 'duplicate', memoDropped: false });
  });

  it('이미 담은 링크에 메모를 썼으면 메모가 버려졌다고 알린다', () => {
    expect(
      shareReducer(savingWith('주말에 볼 것'), {
        type: 'saveSucceeded',
        result: saveResult(true),
      }),
    ).toMatchObject({ kind: 'duplicate', memoDropped: true });
  });

  it('연결이 끊겨 실패하면 담기 영역으로 돌아와 다시 담을 수 있다', () => {
    const failed = shareReducer(savingWith('메모'), {
      type: 'saveFailed',
      kind: 'unknown',
    });
    expect(failed).toEqual({ ...READY, failure: 'unknown' });
    expect(
      shareReducer(failed, { type: 'saveRequested', memo: '메모' }),
    ).toMatchObject({ kind: 'saving', memo: '메모' });
  });

  it('저장할 때 막히면 앱에서 할 일 · 한도 · 링크 오류로 간다', () => {
    expect(
      shareReducer(savingWith(''), {
        type: 'saveFailed',
        kind: 'consentRequired',
      }),
    ).toEqual({ kind: 'blocked', reason: 'consentRequired' });
    expect(
      shareReducer(savingWith(''), {
        type: 'saveFailed',
        kind: 'limitExceeded',
      }),
    ).toMatchObject({ kind: 'limitReached' });
    expect(
      shareReducer(savingWith(''), { type: 'saveFailed', kind: 'urlTooLong' }),
    ).toEqual({ kind: 'invalidLink', reason: 'urlTooLong' });
  });

  it('막힌 상태에서만 다시 확인한다 — 담은 뒤에 확인 중으로 돌아가지 않는다', () => {
    const blocked: ShareState = { kind: 'blocked', reason: 'signedOut' };
    expect(shareReducer(blocked, { type: 'checkStarted' })).toEqual({
      kind: 'checking',
    });
    expect(shareReducer(READY, { type: 'checkStarted' })).toBe(READY);
  });
});
