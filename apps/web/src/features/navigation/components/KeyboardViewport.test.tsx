// 잡으려는 실패: 키보드가 없는 화면(데스크톱 크롬의 휴대폰 흉내)에서 글 칸 포커스만으로 하단 탭이 숨는 것,
// 키보드가 열렸는데 표시가 안 붙거나 닫힌 뒤에도 남는 것, 키보드 위 보이는 영역을 채팅이 따라가지 못하는 것,
// 글 칸 포커스 중 두 손가락 확대를 키보드로 보는 것, 마우스 기기(데스크톱)에서 창 높이를 줄인 것을 키보드로 보는 것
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

beforeEach(() => {
  viewport = new FakeVisualViewport();
  vi.stubGlobal('visualViewport', viewport);
  stubPointer(true);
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
});
