// 잡으려는 실패: 키보드가 없는 화면(데스크톱 크롬의 휴대폰 흉내)에서 글 칸 포커스만으로 하단 탭이 숨는 것,
// 키보드가 열렸는데 표시가 안 붙거나 닫힌 뒤에도 남는 것, 키보드 위 보이는 영역을 채팅이 따라가지 못하는 것
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { KeyboardViewport } from '@/features/navigation/components/KeyboardViewport';

const FULL_HEIGHT = 844;
const KEYBOARD_HEIGHT = 336;

// jsdom 에는 visualViewport 가 없다 — 높이 · 위치와 resize 사건만 흉내 낸다
class FakeVisualViewport extends EventTarget {
  height = FULL_HEIGHT;
  offsetTop = 0;

  resizeTo(height: number, offsetTop = 0) {
    this.height = height;
    this.offsetTop = offsetTop;
    this.dispatchEvent(new Event('resize'));
  }
}

let viewport: FakeVisualViewport;
const root = document.documentElement;

beforeEach(() => {
  viewport = new FakeVisualViewport();
  vi.stubGlobal('visualViewport', viewport);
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
});
