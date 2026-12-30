// 잡으려는 실패: 탭 아래 화면(상세) · 탭이 아닌 화면 · 이름이 겹치는 다른 주소에서 하단 탭이 보이는 것,
// 키보드가 없는데(휴대폰 흉내 · 키보드를 내림) 열렸다고 보거나 주소창 접힘을 키보드로 보는 것, 체크 · 라디오를 글 칸으로 보는 것,
// 앱에서 탭을 오간 만큼 기록이 쌓여 뒤로 가기가 지나온 탭을 거슬러 가는 것, 같은 탭이 기록에 두 번 남는 것,
// 계정을 바꿔 로그인한 뒤 탭을 누르면 앞 계정이 보던 화면으로 돌아가는 것,
// 첫 화면을 옛 캐시로 정하거나, 못 받았을 때 로딩에 갇히거나, 로그인 만료 · 가입 동의로 가는 중에 끼어드는 것(#461)
import { describe, expect, it } from 'vitest';

import {
  KEYBOARD_MIN_HEIGHT,
  isKeyboardOpen,
  hasBottomNav,
  isTextEntry,
  toActiveTab,
  toFirstScreen,
  toTabMove,
} from '@/features/navigation/utils';
import { ApiError, SessionExpiredError } from '@/lib/api/api-error';

describe('toActiveTab', () => {
  it.each(['/collection', '/chat', '/mypage'])(
    '탭 첫 화면(%s)이면 그 탭',
    (pathname) => {
      expect(toActiveTab(pathname)).toBe(pathname);
    },
  );

  it.each(['/collection/3', '/mypage/account', '/import', '/login', '/'])(
    '탭 첫 화면이 아니면(%s) null',
    (pathname) => {
      expect(toActiveTab(pathname)).toBeNull();
    },
  );
});

describe('toTabMove', () => {
  it.each([
    [
      '챗봇 → 컬렉션은 챗봇 위에 쌓는다',
      ['/chat'],
      '/collection',
      { type: 'push' },
    ],
    [
      '컬렉션 → 마이페이지는 바꿔 끼운다',
      ['/chat', '/collection'],
      '/mypage',
      { type: 'replace' },
    ],
    [
      '컬렉션 → 챗봇은 밑의 챗봇으로 돌아간다',
      ['/chat', '/collection'],
      '/chat',
      { type: 'back', steps: 1 },
    ],
    [
      '사이에 다른 화면이 있어도 챗봇까지 돌아간다',
      ['/chat', '/collection', '/import'],
      '/chat',
      { type: 'back', steps: 2 },
    ],
    [
      '챗봇이 여럿이면 가까운 것으로 돌아간다',
      ['/chat', '/chat', '/mypage'],
      '/chat',
      { type: 'back', steps: 1 },
    ],
    [
      '컬렉션에서 연 마이페이지 → 컬렉션은 밑의 컬렉션으로 돌아간다',
      ['/chat', '/collection', '/mypage'],
      '/collection',
      { type: 'back', steps: 1 },
    ],
    [
      '가져오기 → 컬렉션은 밑의 컬렉션으로 돌아간다',
      ['/chat', '/collection', '/import'],
      '/collection',
      { type: 'back', steps: 1 },
    ],
    [
      '컬렉션에서 시작했으면 챗봇을 컬렉션 위에 쌓는다',
      ['/collection'],
      '/chat',
      { type: 'push' },
    ],
    [
      '컬렉션에서 시작했으면 마이페이지를 컬렉션 위에 쌓는다',
      ['/collection'],
      '/mypage',
      { type: 'push' },
    ],
    [
      '컬렉션에서 시작해 연 챗봇 → 마이페이지는 바꿔 끼운다',
      ['/collection', '/chat'],
      '/mypage',
      { type: 'replace' },
    ],
    [
      '컬렉션에서 시작해 연 챗봇 → 컬렉션은 밑의 컬렉션으로 돌아간다',
      ['/collection', '/chat'],
      '/collection',
      { type: 'back', steps: 1 },
    ],
    [
      '탭이 아닌 화면 위에 열린 첫 탭에서도 쌓는다',
      ['/import', '/collection'],
      '/chat',
      { type: 'push' },
    ],
    [
      '탭이 아닌 화면에서 탭으로 가면 바꿔 끼운다',
      ['/import'],
      '/collection',
      { type: 'replace' },
    ],
    [
      '다시 로그인해 컬렉션에서 시작했으면 로그인 전 챗봇으로 가지 않고 쌓는다',
      ['/chat', '/login', '/collection'],
      '/chat',
      { type: 'push' },
    ],
    [
      '다시 로그인한 뒤에 처음 열린 탭 위에서는 바꿔 끼운다',
      ['/chat', '/login', '/collection', '/chat'],
      '/mypage',
      { type: 'replace' },
    ],
    [
      '다른 계정으로 로그인했으면 로그인 전 마이페이지로 돌아가지 않는다',
      ['/chat', '/mypage', '/login', '/chat'],
      '/mypage',
      { type: 'push' },
    ],
    [
      '로그인한 뒤에 연 챗봇으로는 돌아간다',
      ['/chat', '/mypage', '/login', '/chat', '/collection'],
      '/chat',
      { type: 'back', steps: 1 },
    ],
    [
      '지금 탭을 다시 누르면 쌓지 않는다',
      ['/chat'],
      '/chat',
      { type: 'replace' },
    ],
  ] as const)('%s', (_, history, target, expected) => {
    const currentIndex = history.length - 1;
    expect(
      toTabMove({
        history: [...history],
        currentIndex,
        pathname: history[currentIndex] ?? '',
        target,
      }),
    ).toEqual(expected);
  });

  it.each([
    ['/collection', '/chat', 'replace'],
    ['/mypage', '/collection', 'replace'],
    ['/chat', '/collection', 'push'],
  ] as const)(
    '기록을 모르면(navigation 이 없는 웹뷰) 챗봇에서만 쌓는다: %s → %s',
    (pathname, target, type) => {
      expect(
        toTabMove({ history: [], currentIndex: 0, pathname, target }),
      ).toEqual({ type });
    },
  );

  it('앞으로 가기 칸에 남은 챗봇으로는 돌아가지 않는다', () => {
    expect(
      toTabMove({
        history: ['/collection', '/chat'],
        currentIndex: 0,
        pathname: '/collection',
        target: '/chat',
      }),
    ).toEqual({ type: 'push' });
  });
});

describe('hasBottomNav', () => {
  it.each(['/collection', '/chat', '/mypage', '/import'])(
    '탭 첫 화면과 가져오기(%s)에는 둔다',
    (pathname) => {
      expect(hasBottomNav(pathname)).toBe(true);
    },
  );

  it.each(['/collection/3', '/mypage/account', '/login', '/chatting', '/'])(
    '그 밖의 화면(%s)에는 두지 않는다',
    (pathname) => {
      expect(hasBottomNav(pathname)).toBe(false);
    },
  );
});

describe('isKeyboardOpen', () => {
  const FULL = 844;

  it('글 칸 포커스에 보이는 높이가 키보드만큼 줄면 열림', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: true,
        wasOpen: false,
        viewportHeight: FULL - 336,
        previousHeight: FULL - 336,
        fullHeight: FULL,
      }),
    ).toBe(true);
  });

  it('글 칸 포커스여도 높이가 그대로면 닫힘 — 키보드가 없는 화면 · 키보드를 내린 때', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: true,
        wasOpen: false,
        viewportHeight: FULL,
        previousHeight: FULL,
        fullHeight: FULL,
      }),
    ).toBe(false);
  });

  it('주소창이 접히고 펴지는 만큼 줄어든 것은 닫힘', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: true,
        wasOpen: false,
        viewportHeight: FULL - (KEYBOARD_MIN_HEIGHT - 1),
        previousHeight: FULL - (KEYBOARD_MIN_HEIGHT - 1),
        fullHeight: FULL,
      }),
    ).toBe(false);
  });

  it('열린 뒤 포커스가 글 칸을 떠나도(버튼을 누름) 높이가 줄어 있는 동안은 열림', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: false,
        wasOpen: true,
        viewportHeight: FULL - 336,
        previousHeight: FULL - 336,
        fullHeight: FULL,
      }),
    ).toBe(true);
  });

  it('열린 뒤 글 칸을 떠나 높이가 돌아오면 닫힘', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: false,
        wasOpen: true,
        viewportHeight: FULL,
        previousHeight: FULL - 336,
        fullHeight: FULL,
      }),
    ).toBe(false);
  });

  it('글 칸을 떠난 뒤 높이가 조금이라도 커지면 닫힘 — 키보드 없던 높이가 실제보다 크게 남았어도(화면 돌림)', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: false,
        wasOpen: true,
        viewportHeight: 390,
        previousHeight: 220,
        fullHeight: FULL,
      }),
    ).toBe(false);
  });

  it('열리기 전에 글 칸 포커스가 없으면 높이가 줄어도 닫힘', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: false,
        wasOpen: false,
        viewportHeight: FULL - 336,
        previousHeight: FULL - 336,
        fullHeight: FULL,
      }),
    ).toBe(false);
  });
});

describe('isTextEntry', () => {
  it.each([
    '<textarea></textarea>',
    '<input type="text">',
    '<input type="url">',
    '<input>',
  ])('%s 는 글 칸', (html) => {
    document.body.innerHTML = html;
    expect(isTextEntry(document.body.firstElementChild)).toBe(true);
  });

  it.each([
    '<input type="checkbox">',
    '<input type="radio">',
    '<button></button>',
  ])('%s 는 글 칸이 아님', (html) => {
    document.body.innerHTML = html;
    expect(isTextEntry(document.body.firstElementChild)).toBe(false);
  });

  it('포커스가 없으면(null) 글 칸이 아님', () => {
    expect(isTextEntry(null)).toBe(false);
  });
});

describe('toFirstScreen', () => {
  const received = { error: null, isFetching: false };
  const failure = (status: number, code: string) =>
    new ApiError({
      kind: 'http',
      message: '요청을 처리하지 못했어요.',
      url: '/chats/current',
      status,
      code,
    });

  it('저장물이 있으면 채팅, 하나도 없으면 컬렉션', () => {
    expect(toFirstScreen({ ...received, hasSavedItems: true })).toBe('/chat');
    expect(toFirstScreen({ ...received, hasSavedItems: false })).toBe(
      '/collection',
    );
  });

  it('받는 중이면 옛 값이 있어도 기다린다', () => {
    expect(
      toFirstScreen({ hasSavedItems: null, error: null, isFetching: true }),
    ).toBeNull();
    expect(
      toFirstScreen({ hasSavedItems: false, error: null, isFetching: true }),
    ).toBeNull();
  });

  it.each([null, true])(
    '못 받았으면 옛 값(%s)과 상관없이 컬렉션으로 보낸다',
    (hasSavedItems) => {
      expect(
        toFirstScreen({
          hasSavedItems,
          error: failure(500, 'INTERNAL_ERROR'),
          isFetching: false,
        }),
      ).toBe('/collection');
    },
  );

  it.each([
    ['로그인이 끝남', new SessionExpiredError(failure(401, 'UNAUTHORIZED'))],
    ['가입 동의가 남음', failure(403, 'AUTH_TERMS_AGREEMENT_REQUIRED')],
  ])('%s 실패면 다른 곳이 보내므로 기다린다', (_, error) => {
    for (const hasSavedItems of [null, true])
      expect(
        toFirstScreen({ hasSavedItems, error, isFetching: false }),
      ).toBeNull();
  });
});
