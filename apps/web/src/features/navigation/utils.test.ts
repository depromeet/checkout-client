// 잡으려는 실패: 탭 아래 화면(상세) · 탭이 아닌 화면 · 이름이 겹치는 다른 주소에서 하단 탭이 보이는 것,
// 키보드가 없는데(휴대폰 흉내 · 키보드를 내림) 열렸다고 보거나 주소창 접힘을 키보드로 보는 것, 체크 · 라디오를 글 칸으로 보는 것
import { describe, expect, it } from 'vitest';

import {
  KEYBOARD_MIN_HEIGHT,
  isKeyboardOpen,
  isTextEntry,
  toActiveTab,
} from '@/features/navigation/utils';

describe('toActiveTab', () => {
  it.each(['/collection', '/chat', '/import'])(
    '탭 첫 화면(%s)이면 그 탭',
    (pathname) => {
      expect(toActiveTab(pathname)).toBe(pathname);
    },
  );

  it.each(['/collection/3', '/mypage', '/login', '/chatting', '/'])(
    '탭 첫 화면이 아니면(%s) null',
    (pathname) => {
      expect(toActiveTab(pathname)).toBeNull();
    },
  );
});

describe('isKeyboardOpen', () => {
  const FULL = 844;

  it('글 칸 포커스에 보이는 높이가 키보드만큼 줄면 열림', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: true,
        viewportHeight: FULL - 336,
        fullHeight: FULL,
      }),
    ).toBe(true);
  });

  it('글 칸 포커스여도 높이가 그대로면 닫힘 — 키보드가 없는 화면 · 키보드를 내린 때', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: true,
        viewportHeight: FULL,
        fullHeight: FULL,
      }),
    ).toBe(false);
  });

  it('주소창이 접히고 펴지는 만큼 줄어든 것은 닫힘', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: true,
        viewportHeight: FULL - (KEYBOARD_MIN_HEIGHT - 1),
        fullHeight: FULL,
      }),
    ).toBe(false);
  });

  it('글 칸 포커스가 없으면 높이가 줄어도 닫힘', () => {
    expect(
      isKeyboardOpen({
        textEntryFocused: false,
        viewportHeight: FULL - 336,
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
