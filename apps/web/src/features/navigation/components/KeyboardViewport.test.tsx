// 잡으려는 실패: 키보드가 없는 화면(데스크톱 크롬의 휴대폰 흉내)에서 글 칸 포커스만으로 하단 탭이 숨는 것,
// 키보드가 열렸는데 표시가 안 붙거나 닫힌 뒤에도 남는 것, 키보드 위 보이는 영역을 채팅이 따라가지 못하는 것,
// 글 칸 포커스 중 두 손가락 확대를 키보드로 보는 것, 마우스 기기(데스크톱)에서 창 높이를 줄인 것을 키보드로 보는 것,
// 앱 칸이 붙고 풀릴 때 보던 자리가 맨 위로 튀거나 입력칸이 보이는 영역 밖에 남는 것(#220),
// 키보드가 떠 있는데 버튼에 포커스가 가는 순간(Android Chrome) 표시를 떼 화면이 바뀌어 그 버튼이 눌리지 않는 것(#258),
// iOS 가 페이지를 끌어올렸는데 보이는 영역 위치(offsetTop)가 늦게 와 앱 칸이 그만큼 위로 튀는 것(#285)
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { KeyboardViewport } from '@/features/navigation/components/KeyboardViewport';

const FULL_HEIGHT = 844;
const KEYBOARD_HEIGHT = 336;

// jsdom 에는 visualViewport 가 없다 — 높이 · 위치 · 확대 배율과 resize 사건만 흉내 낸다
class FakeVisualViewport extends EventTarget {
  height = FULL_HEIGHT;
  offsetTop = 0;
  scale = 1;

  resizeTo(height: number, offsetTop = 0) {
    this.height = height;
    this.offsetTop = offsetTop;
    this.dispatchEvent(new Event('resize'));
  }

  // 확대하면 보이는 높이(CSS px)가 배율만큼 준다 — 화면의 실제 높이는 그대로
  zoomTo(scale: number) {
    this.scale = scale;
    this.height = FULL_HEIGHT / scale;
    this.dispatchEvent(new Event('resize'));
  }
}

let viewport: FakeVisualViewport;
const root = document.documentElement;

// jsdom 에는 matchMedia 가 없다 — 손가락 기기인지만 흉내 낸다(기본은 휴대폰)
function stubPointer(coarse: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(pointer: coarse)' && coarse,
  }));
}

// jsdom 은 스크롤하지 않는다 — 문서 스크롤 위치 · 옮기기 · 요소를 보이게 하기만 흉내 낸다
const scrollTo = vi.fn();
const scrollIntoView = vi.fn();

beforeEach(() => {
  viewport = new FakeVisualViewport();
  vi.stubGlobal('visualViewport', viewport);
  stubPointer(true);
  vi.stubGlobal('scrollY', 0);
  vi.stubGlobal('scrollTo', scrollTo);
  scrollTo.mockClear();
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderWithField() {
  const field = document.createElement('textarea');
  document.body.append(field);
  render(<KeyboardViewport />);
  return field;
}

/** 루트 레이아웃의 앱 칸과 그 안의 글 칸 */
function renderInAppShell() {
  const shell = document.createElement('div');
  shell.setAttribute('data-app-shell', '');
  const field = document.createElement('textarea');
  shell.append(field);
  document.body.append(shell);
  render(<KeyboardViewport />);
  return { shell, field };
}

describe('KeyboardViewport', () => {
  it('글 칸에 포커스가 있어도 보이는 높이가 그대로면 열림 표시를 달지 않는다', () => {
    const field = renderWithField();

    act(() => field.focus());

    expect(root).not.toHaveAttribute('data-keyboard-open');
  });

  it('글 칸 포커스 뒤 키보드만큼 높이가 줄면 열림 표시와 보이는 영역을 알린다', () => {
    const field = renderWithField();

    act(() => {
      field.focus();
      viewport.resizeTo(FULL_HEIGHT - KEYBOARD_HEIGHT, 120);
    });

    expect(root).toHaveAttribute('data-keyboard-open');
    expect(root.style.getPropertyValue('--visual-viewport-height')).toBe(
      `${FULL_HEIGHT - KEYBOARD_HEIGHT}px`,
    );
    expect(root.style.getPropertyValue('--visual-viewport-top')).toBe('120px');
  });

  it('포커스가 남은 채 키보드를 내리면 열림 표시를 뗀다', () => {
    const field = renderWithField();
    act(() => {
      field.focus();
      viewport.resizeTo(FULL_HEIGHT - KEYBOARD_HEIGHT);
    });

    act(() => viewport.resizeTo(FULL_HEIGHT));

    expect(root).not.toHaveAttribute('data-keyboard-open');
  });

  it('열린 채 iOS 가 페이지를 끌어올리면 보이는 영역 위치가 늦게 와도 끌어올린 만큼 바로 붙인다', () => {
    const field = renderWithField();
    act(() => {
      field.focus();
      viewport.resizeTo(FULL_HEIGHT - KEYBOARD_HEIGHT);
    });

    // 실기기 기록: 페이지는 303 올라갔는데 offsetTop 은 아직 0
    vi.stubGlobal('scrollY', 303);
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });

    expect(root.style.getPropertyValue('--visual-viewport-top')).toBe('303px');
  });

  it('열린 채 포커스가 버튼으로 옮겨가도 키보드가 내려가기 전까지는 열림 표시를 둔다', () => {
    const field = renderWithField();
    const button = document.createElement('button');
    document.body.append(button);
    act(() => {
      field.focus();
      viewport.resizeTo(FULL_HEIGHT - KEYBOARD_HEIGHT);
    });

    // Android Chrome 은 누른 버튼에 포커스를 준다 — 이 순간 표시를 떼면 화면이 바뀌어 click 이 다른 요소에 떨어진다
    act(() => button.focus());
    expect(root).toHaveAttribute('data-keyboard-open');

    act(() => viewport.resizeTo(FULL_HEIGHT));
    expect(root).not.toHaveAttribute('data-keyboard-open');
  });

  it('마우스 기기면 글 칸 포커스 중 높이가 줄어도(창 줄이기 · DevTools 도킹) 열림 표시를 달지 않는다', () => {
    stubPointer(false);
    const field = renderWithField();

    act(() => {
      field.focus();
      viewport.resizeTo(FULL_HEIGHT - KEYBOARD_HEIGHT);
    });

    expect(root).not.toHaveAttribute('data-keyboard-open');
  });

  it('글 칸 포커스 중 두 손가락으로 확대만 하면 열림 표시를 달지 않는다', () => {
    const field = renderWithField();

    act(() => {
      field.focus();
      viewport.zoomTo(2);
    });

    expect(root).not.toHaveAttribute('data-keyboard-open');
  });

  it('키보드가 열리면 보던 문서 스크롤 자리를 앱 칸으로 옮기고 입력칸을 보이게 한다', () => {
    const { shell, field } = renderInAppShell();
    vi.stubGlobal('scrollY', 640);

    act(() => {
      field.focus();
      viewport.resizeTo(FULL_HEIGHT - KEYBOARD_HEIGHT);
    });

    expect(shell.scrollTop).toBe(640);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    expect(scrollIntoView.mock.contexts).toEqual([field]);
  });

  it('공용 입력 칸이면 글 칸이 아니라 칸 전체(테두리 · 글자 수 · 안내)를 보이게 한다', () => {
    const { shell, field } = renderInAppShell();
    const box = document.createElement('div');
    box.setAttribute('data-field', '');
    shell.append(box);
    box.append(field);

    act(() => {
      field.focus();
      viewport.resizeTo(FULL_HEIGHT - KEYBOARD_HEIGHT);
    });

    expect(scrollIntoView.mock.contexts).toEqual([box]);
  });

  it('키보드가 닫히면 앱 칸 스크롤 자리를 문서로 되돌린다', () => {
    const { shell, field } = renderInAppShell();
    act(() => {
      field.focus();
      viewport.resizeTo(FULL_HEIGHT - KEYBOARD_HEIGHT);
    });
    shell.scrollTop = 300;

    act(() => viewport.resizeTo(FULL_HEIGHT));

    expect(scrollTo).toHaveBeenCalledWith(0, 300);
  });

  it('열린 채 보이는 영역만 움직이면 스크롤 자리를 다시 옮기지 않는다', () => {
    const { field } = renderInAppShell();
    act(() => {
      field.focus();
      viewport.resizeTo(FULL_HEIGHT - KEYBOARD_HEIGHT);
    });
    scrollIntoView.mockClear();

    act(() => viewport.resizeTo(FULL_HEIGHT - KEYBOARD_HEIGHT, 80));

    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
