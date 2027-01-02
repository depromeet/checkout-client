// 잡으려는 실패:
// - 공유받은 글에 섞인 링크를 못 찾거나, 링크 없는 공유를 서버로 보낸다
// - 사파리 사전 처리를 켠 뒤 주소 · 글 제목을 못 받거나, 모양이 다른 값을 믿는다
// - 고친 링크 · 메모를 웹 담기 영역과 다른 기준으로 막거나 통과시킨다
// - 열 때 막힌 이유(로그인 · 가입 · 동의 · 한도)를 엉뚱한 순서로 보여, 메모를 다 쓴 뒤에야 막힌 걸 안다
// - 저장 실패 코드를 다른 상태로 보낸다(동의 철회를 저장 실패로, 세션 끝을 다시 시도로)
// - 저장 중 · 끝난 뒤 늦게 온 사건이 상태를 되돌리거나, 실패한 뒤 다시 담을 수 없다
// - 이미 담은 링크에 쓴 메모가 버려졌는지 잘못 알린다
// - 다시 동의한 뒤 누르지 않은 저장을 하거나, [담기]를 누른 메모를 잃는다
import { describe, expect, it } from 'vitest';

import { dailyLimitSchema } from '@/features/share/api/daily-limit.schema';
import { myInfoSchema } from '@/features/share/api/get-my-info.schema';
import { saveItemSchema } from '@/features/share/api/save-item.schema';
import {
  type ConsentResult,
  holdsSheet,
  INITIAL_SHARE_STATE,
  isRemainingEmphasized,
  isRequestPending,
  isRetryableSaveFailure,
  isSaveDisabled,
  linkPreviewOf,
  type OpenCheck,
  openedState,
  pickSharedLink,
  shareAppPath,
  sharePanelOf,
  shareReducer,
  type ShareState,
  shareToastDuration,
  shareToastOf,
  toSaveErrorKind,
  URL_MAX_LENGTH,
  urlInputError,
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
      chip: null,
      reclassifying: false,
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

describe('shareToastOf', () => {
  it.each([
    [false, 'saved'],
    [true, 'duplicate'],
  ] as const)(
    'alreadySaved가 %s이면 시트가 내려가는 동안 기존 폼을 유지하고 %s 토스트를 띄운다',
    (alreadySaved, expected) => {
      const saving = savingWith('메모');
      const result = shareReducer(saving, {
        type: 'saveSucceeded',
        result: saveResult(alreadySaved),
      });
      expect(shareToastOf(result)).toBe(expected);
      expect(result).toMatchObject({
        form: { link: LINK, saveLimit: limit(3) },
      });
    },
  );

  it('저장 중 · 실패 · 로그인 필요 상태에서는 토스트로 전환하지 않는다', () => {
    const saving = savingWith('메모');
    expect(shareToastOf(saving)).toBeNull();
    for (const kind of ['unknown', 'signedOut'] as const) {
      const failed = shareReducer(saving, { type: 'saveFailed', kind });
      expect(shareToastOf(failed)).toBeNull();
    }
  });
});

describe('shareToastDuration', () => {
  it('완료는 1.5초, 보러가기가 있는 중복은 3초 동안 보인다', () => {
    expect(shareToastDuration('saved', false)).toBe(1_500);
    expect(shareToastDuration('duplicate', false)).toBe(3_000);
  });

  it('화면 읽기 기능을 사용하면 직접 닫을 때까지 기다린다', () => {
    expect(shareToastDuration('saved', true)).toBeNull();
    expect(shareToastDuration('duplicate', true)).toBeNull();
  });
});

describe('shareAppPath', () => {
  it.each([
    ['정리 전', 'PENDING', false, '/collection/all'],
    ['정리 중', 'PROCESSING', false, '/collection/all'],
    [
      '메모로 분류 중',
      'PROCESSING',
      true,
      '/collection/items/41?from=duplicate',
    ],
    ['정리 실패', 'FAILED', false, '/collection/items/41?from=duplicate'],
    ['정리 완료', null, false, '/collection/items/41?from=duplicate'],
  ] as const)(
    '%s인 저장물의 보러가기가 갈 곳',
    (_name, chip, reclassifying, expected) => {
      const result = saveResult(true);
      const duplicate = shareReducer(savingWith(''), {
        type: 'saveSucceeded',
        result: { ...result, item: { ...result.item, chip, reclassifying } },
      });
      expect(shareAppPath(duplicate)).toBe(expected);
    },
  );

  it('앱을 열라는 안내는 로그인 화면을 열고 가입은 앱 첫 화면을 연다', () => {
    expect(shareAppPath({ kind: 'blocked', reason: 'signedOut' })).toBe(
      '/login',
    );
    expect(shareAppPath({ kind: 'blocked', reason: 'signupRequired' })).toBe(
      '/',
    );
  });
});

describe('pickSharedLink', () => {
  it('주소가 오면 그 주소를 링크 칸에 채운다', () => {
    expect(pickSharedLink({ url: 'https://youtu.be/abc?t=90' })).toBe(
      'https://youtu.be/abc?t=90',
    );
  });

  it('주소 없이 글만 오면 글의 첫 링크를 채운다 — 서버가 뽑는 기준과 같다', () => {
    expect(
      pickSharedLink({
        text: '주말에 볼 영상 https://youtu.be/abc 그리고 https://b.com',
      }),
    ).toBe('https://youtu.be/abc');
  });

  it('주소가 링크가 아니면 함께 온 글에서 찾는다', () => {
    expect(
      pickSharedLink({ url: 'file:///tmp/a.png', text: 'https://a.com/x' }),
    ).toBe('https://a.com/x');
  });

  it('사파리 사전 처리를 켜 주소가 오지 않으면 사전 처리의 페이지 주소를 쓴다', () => {
    expect(
      pickSharedLink({
        preprocessingResults: {
          url: 'https://blog.example.com/a',
          title: '글',
        },
      }),
    ).toBe('https://blog.example.com/a');
  });

  it('사전 처리 결과의 모양이 다르면 없는 것으로 본다', () => {
    expect(
      pickSharedLink({ preprocessingResults: { href: 'https://a.com' } }),
    ).toBeNull();
  });

  it('링크가 없으면 null — 서버를 부르지 않는다', () => {
    expect(pickSharedLink({ text: '장보기 목록' })).toBeNull();
    expect(pickSharedLink({})).toBeNull();
  });
});

describe('linkPreviewOf', () => {
  it('사파리에서 공유하면 사전 처리가 읽은 글 제목을 쓴다', () => {
    expect(
      linkPreviewOf(
        {
          preprocessingResults: {
            url: 'https://blog.example.com/a',
            title: '  리액트 렌더링 정리  ',
          },
        },
        'https://blog.example.com/a',
      ),
    ).toEqual({
      title: '리액트 렌더링 정리',
      link: 'https://blog.example.com/a',
    });
  });

  it('사전 처리 제목이 비었으면 호스트로 대신한다', () => {
    expect(
      linkPreviewOf(
        {
          preprocessingResults: {
            url: 'https://blog.example.com/a',
            title: '',
          },
        },
        'https://blog.example.com/a',
      ).title,
    ).toBe('blog.example.com');
  });

  it('"제목 링크" 글로 공유하면 링크를 뺀 글을 제목으로 쓴다', () => {
    expect(
      linkPreviewOf(
        { text: '주말에 볼 영상 https://youtu.be/abc' },
        'https://youtu.be/abc',
      ),
    ).toEqual({ title: '주말에 볼 영상', link: 'https://youtu.be/abc' });
  });

  it('글 가운데의 링크를 빼도 공백이 겹치지 않는다', () => {
    expect(
      linkPreviewOf(
        { text: '이거 봐 https://toss.tech/article/x\n재밌다' },
        'https://toss.tech/article/x',
      ).title,
    ).toBe('이거 봐 재밌다');
  });

  it('안드로이드에서 제목이 따로 오면(크롬 등) 그 제목을 글보다 먼저 쓴다', () => {
    const link = 'https://toss.tech/article/40018';
    expect(
      linkPreviewOf(
        { subject: '토스 기술 블로그, 토스 테크', text: link },
        link,
      ).title,
    ).toBe('토스 기술 블로그, 토스 테크');
    expect(
      linkPreviewOf(
        { subject: '글 제목', text: `글 제목과 요약 ${link}` },
        link,
      ).title,
    ).toBe('글 제목');
  });

  it('따로 온 제목이 비었거나 링크 그대로면 다음 후보를 쓴다', () => {
    const link = 'https://toss.tech/article/40018';
    expect(linkPreviewOf({ subject: ' ', text: link }, link).title).toBe(
      'toss.tech',
    );
    expect(
      linkPreviewOf({ subject: link, text: `읽을 글 ${link}` }, link).title,
    ).toBe('읽을 글');
  });

  it('주소만 오면 호스트를 제목으로 쓴다 — www. 는 뺀다', () => {
    expect(linkPreviewOf({}, 'https://www.instagram.com/p/abc/')).toEqual({
      title: 'instagram.com',
      link: 'https://www.instagram.com/p/abc/',
    });
    expect(
      linkPreviewOf({ text: 'https://youtu.be/abc' }, 'https://youtu.be/abc')
        .title,
    ).toBe('youtu.be');
  });
});

describe('urlInputError', () => {
  it('비었으면 보지 않는다 — [담기]가 꺼져 있다', () => {
    expect(urlInputError('  ')).toBeNull();
  });

  it('링크가 없으면 형식 오류, 글이 섞여도 링크가 있으면 통과다', () => {
    expect(urlInputError('youtu.be/abc')).toBe('invalidUrl');
    expect(urlInputError('볼 영상 https://youtu.be/abc')).toBeNull();
  });

  it('링크가 2048자를 넘으면 너무 긺이다', () => {
    const base = 'https://a.com/';
    const atLimit = base + 'x'.repeat(URL_MAX_LENGTH - base.length);
    expect(urlInputError(atLimit)).toBeNull();
    expect(urlInputError(`${atLimit}x`)).toBe('urlTooLong');
  });
});

describe('isSaveDisabled', () => {
  it('링크가 비었거나 한도를 다 썼으면 끈다', () => {
    expect(isSaveDisabled(' ', '', false)).toBe(true);
    expect(isSaveDisabled('https://a.com', '', true)).toBe(true);
    expect(isSaveDisabled('https://a.com', '', false)).toBe(false);
  });

  it('메모는 앞뒤 공백을 뺀 길이가 200자를 넘을 때만 끈다', () => {
    expect(
      isSaveDisabled('https://a.com', ` ${'가'.repeat(200)} `, false),
    ).toBe(false);
    expect(isSaveDisabled('https://a.com', '가'.repeat(201), false)).toBe(true);
  });
});

describe('isRemainingEmphasized', () => {
  it('3개 이하로 남거나 다 쓰면 강조한다', () => {
    expect(isRemainingEmphasized(4)).toBe(false);
    expect(isRemainingEmphasized(3)).toBe(true);
    expect(isRemainingEmphasized(0)).toBe(true);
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

  it('로그아웃 상태이거나 저장 도중 세션이 끝나면 다시 담기를 막고 로그인으로 보낸다', () => {
    const signedOut = openedState(check({ sessionEnded: true }));
    const expired = shareReducer(savingWith('메모'), {
      type: 'saveFailed',
      kind: 'signedOut',
    });
    expect(expired).toEqual(signedOut);
    expect(shareReducer(expired, { type: 'saveRequested', memo: '' })).toBe(
      expired,
    );
    expect(shareAppPath(expired)).toBe('/login');
  });

  it('약관 동의가 남았으면 동의 철회보다 가입이 먼저다', () => {
    expect(openedState(check({ me: me(true, false) }))).toEqual({
      kind: 'blocked',
      reason: 'signupRequired',
    });
  });

  it('외부 AI 전송 동의를 철회했으면 동의를 먼저 받는다', () => {
    expect(openedState(check({ me: me(false, false) }))).toMatchObject({
      kind: 'consentRequired',
      pendingMemo: null,
      phase: 'idle',
    });
  });

  it('철회했어도 한도를 다 썼으면 한도가 먼저다 — 동의해도 바로 담을 수 없다', () => {
    expect(
      openedState(check({ me: me(false, false), saveLimit: limit(20) })),
    ).toMatchObject({ kind: 'limitReached' });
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

describe('IMPORT-07 공유 시트 안에서 다시 동의', () => {
  const onOpen = openedState(check({ me: me(false, false) }));
  const onSave = shareReducer(savingWith('주말에 볼 것'), {
    type: 'saveFailed',
    kind: 'consentRequired',
  });
  const submit = (state: ShareState) =>
    shareReducer(state, { type: 'consentSubmitted' });
  const finish = (state: ShareState, result: ConsentResult) =>
    shareReducer(submit(state), { type: 'consentFinished', result });

  it('열 때 철회 상태였으면 동의한 뒤 담기 화면에서 [담기]를 기다린다', () => {
    expect(sharePanelOf(onOpen)).toBe('consent');
    const agreed = finish(onOpen, 'agreed');
    expect(agreed).toEqual(READY);
    expect(sharePanelOf(agreed)).toBe('form');
  });

  it('[담기]를 누른 뒤 막혔으면 동의에 이어 그 메모로 바로 저장한다', () => {
    expect(onSave).toMatchObject({
      kind: 'consentRequired',
      pendingMemo: '주말에 볼 것',
      phase: 'idle',
    });
    const saving = finish(onSave, 'agreed');
    expect(saving).toMatchObject({ kind: 'saving', memo: '주말에 볼 것' });
    const saved = shareReducer(saving, {
      type: 'saveSucceeded',
      result: saveResult(false),
    });
    expect(shareToastOf(saved)).toBe('saved');
    // 저장하는 동안과 시트가 내려가는 동안 담기 화면이 잠깐 비치지 않는다
    expect([saving, saved].map(sharePanelOf)).toEqual(['consent', 'consent']);
  });

  it('동의한 뒤 저장에 실패하면 담기 화면에서 다시 담는다', () => {
    const failed = shareReducer(finish(onSave, 'agreed'), {
      type: 'saveFailed',
      kind: 'unknown',
    });
    expect(isRetryableSaveFailure(failed)).toBe(true);
    expect(sharePanelOf(failed)).toBe('form');
  });

  it('동의한 뒤에도 서버가 동의를 요구하면 동의 안내에서 실패를 알리고 메모를 지킨다', () => {
    expect(
      shareReducer(finish(onSave, 'agreed'), {
        type: 'saveFailed',
        kind: 'consentRequired',
      }),
    ).toMatchObject({ phase: 'failed', pendingMemo: '주말에 볼 것' });
  });

  it('동의하지 못하면 메모를 지킨 채 다시 동의할 수 있다', () => {
    const failed = finish(onSave, 'failed');
    expect(failed).toMatchObject({
      phase: 'failed',
      pendingMemo: '주말에 볼 것',
    });
    expect(submit(failed)).toEqual(submit(onSave));
  });

  it('저장하거나 동의를 처리하는 동안에만 시트를 닫지 못하게 막고, iOS 끌어내리기는 결과 토스트가 끝날 때까지 막는다', () => {
    const pending = [
      savingWith(''),
      submit(onOpen),
      submit(onSave),
      finish(onSave, 'agreed'),
    ];
    expect(pending.map(isRequestPending)).toEqual([true, true, true, true]);
    expect(pending.map(holdsSheet)).toEqual([true, true, true, true]);
    const results = [false, true].map((alreadySaved) =>
      shareReducer(savingWith(''), {
        type: 'saveSucceeded',
        result: saveResult(alreadySaved),
      }),
    );
    expect(results.map(isRequestPending)).toEqual([false, false]);
    expect(results.map(holdsSheet)).toEqual([true, true]);
    const closable = [
      INITIAL_SHARE_STATE,
      READY,
      shareReducer(savingWith(''), { type: 'saveFailed', kind: 'unknown' }),
      onOpen,
      onSave,
      finish(onOpen, 'failed'),
    ];
    expect(closable.map(isRequestPending)).toEqual(closable.map(() => false));
    expect(closable.map(holdsSheet)).toEqual(closable.map(() => false));
  });

  it('동의 전에는 저장할 수 없고, 누르지 않은 동의의 결과는 무시한다', () => {
    for (const state of [onOpen, submit(onOpen)]) {
      expect(shareReducer(state, { type: 'saveRequested', memo: '' })).toBe(
        state,
      );
    }
    expect(submit(submit(onOpen))).toEqual(submit(onOpen));
    expect(
      shareReducer(onOpen, { type: 'consentFinished', result: 'agreed' }),
    ).toBe(onOpen);
  });

  it.each(['signedOut', 'signupRequired'] as const)(
    '다시 동의하는 중 %s이면 앱 안내로 바뀐다',
    (result) => {
      expect(finish(onOpen, result)).toEqual({
        kind: 'blocked',
        reason: result,
      });
    },
  );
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
    expect(isRetryableSaveFailure(failed)).toBe(true);
    const retry = shareReducer(failed, {
      type: 'saveRequested',
      memo: '고친 메모',
    });
    expect(retry).toEqual(savingWith('고친 메모'));
    expect(isRetryableSaveFailure(retry)).toBe(false);
    const saved = shareReducer(retry, {
      type: 'saveSucceeded',
      result: saveResult(false),
    });
    expect(saved.kind).toBe('saved');
    expect(isRetryableSaveFailure(saved)).toBe(false);
  });

  it.each([
    'invalidUrl',
    'urlTooLong',
    'memoTooLong',
    'limitExceeded',
    'signedOut',
  ] as const)(
    '%s 오류에는 일반 저장 실패 안내와 다시 담기를 표시하지 않는다',
    (kind) => {
      const state = shareReducer(savingWith(''), { type: 'saveFailed', kind });
      expect(isRetryableSaveFailure(state)).toBe(false);
    },
  );

  it('재시도도 실패하면 다시 담기 상태로 돌아온다', () => {
    const failed = shareReducer(savingWith(''), {
      type: 'saveFailed',
      kind: 'unknown',
    });
    const retry = shareReducer(failed, { type: 'saveRequested', memo: '' });
    expect(
      shareReducer(retry, { type: 'saveFailed', kind: 'unknown' }),
    ).toEqual(failed);
  });

  it('저장할 때 막히면 앱에서 할 일 · 한도로 간다', () => {
    expect(
      shareReducer(savingWith(''), {
        type: 'saveFailed',
        kind: 'consentRequired',
      }),
    ).toMatchObject({
      kind: 'consentRequired',
      form: { link: LINK },
    });
    expect(
      shareReducer(savingWith(''), {
        type: 'saveFailed',
        kind: 'limitExceeded',
      }),
    ).toMatchObject({ kind: 'limitReached' });
  });

  it('서버가 링크를 받지 않으면 담기 영역으로 돌아와 칸 아래에 알린다 — 링크를 고쳐 다시 담는다', () => {
    expect(
      shareReducer(savingWith(''), { type: 'saveFailed', kind: 'urlTooLong' }),
    ).toEqual({ ...READY, failure: 'urlTooLong' });
    expect(
      shareReducer(savingWith(''), { type: 'saveFailed', kind: 'invalidUrl' }),
    ).toEqual({ ...READY, failure: 'invalidUrl' });
  });
});
