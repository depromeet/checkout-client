// 잡으려는 실패: 끌기 끝에 오는 click 이 누르기로 처리돼 끌어서 정한 것을 되돌리는 것,
// 끌고 난 뒤(그 click 이 오지 않았을 때) 다음 키보드 누르기가 끌기 끝의 click 으로 오인돼 무시되는 것,
// 끌기 시작을 거절했는데(닫히는 중인 시트) 끄는 움직임이 그대로 전해지는 것
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSheetDrag } from '@/components/bottom-sheet/useSheetDrag';

// jsdom 은 포인터 붙잡기가 없다 — 부르기만 받는다
beforeEach(() => {
  HTMLElement.prototype.setPointerCapture = vi.fn();
});

function DragHandle({
  allowDrag = true,
  onMove = vi.fn(),
  onPress,
}: {
  allowDrag?: boolean;
  onMove?: (deltaY: number) => void;
  onPress: () => void;
}) {
  const { dragHandlers, consumeDragClick } = useSheetDrag({
    onDragStart: () => allowDrag,
    onDragMove: onMove,
    onDragEnd: vi.fn(),
  });
  return (
    <button
      type="button"
      data-sheet-drag-handle
      {...dragHandlers}
      onClick={() => {
        if (!consumeDragClick()) onPress();
      }}
    >
      손잡이
    </button>
  );
}

function drag(element: HTMLElement) {
  fireEvent.pointerDown(element, { button: 0, clientY: 100, pointerId: 1 });
  fireEvent.pointerMove(element, { clientY: 140, pointerId: 1 });
  fireEvent.pointerUp(element, { clientY: 140, pointerId: 1 });
}

describe('useSheetDrag', () => {
  it('끌기 바로 뒤에 오는 click 은 누르기로 치지 않는다', () => {
    const onPress = vi.fn();
    render(<DragHandle onPress={onPress} />);
    const handle = screen.getByRole('button', { name: '손잡이' });

    drag(handle);
    fireEvent.click(handle);

    expect(onPress).not.toHaveBeenCalled();
  });

  it('끌고 난 뒤 click 이 오지 않았으면 다음 키보드 누르기는 그대로 누르기다', () => {
    vi.useFakeTimers();
    const onPress = vi.fn();
    render(<DragHandle onPress={onPress} />);
    const handle = screen.getByRole('button', { name: '손잡이' });

    drag(handle);
    act(() => vi.runAllTimers());
    // 키보드 Enter 는 pointerdown 없이 click 만 온다
    fireEvent.click(handle);

    expect(onPress).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('끌기 시작을 거절하면 움직임을 전하지 않는다', () => {
    const onMove = vi.fn();
    render(<DragHandle allowDrag={false} onMove={onMove} onPress={vi.fn()} />);

    drag(screen.getByRole('button', { name: '손잡이' }));

    expect(onMove).not.toHaveBeenCalled();
  });
});
