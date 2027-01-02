// 잡으려는 실패: 끌기 시작을 거절했는데(닫히는 중인 시트) 끄는 움직임이 그대로 전해지는 것, 시트 안 버튼을 누르다 시트가 끌리는 것
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSheetDrag } from '@/components/bottom-sheet/useSheetDrag';

// jsdom 은 포인터 붙잡기가 없다 — 부르기만 받는다
beforeEach(() => {
  HTMLElement.prototype.setPointerCapture = vi.fn();
});

interface DragAreaProps {
  allowDrag: boolean;
  onMove: (deltaY: number) => void;
}

function DragArea({ allowDrag, onMove }: DragAreaProps) {
  const { dragHandlers } = useSheetDrag({
    onDragStart: () => allowDrag,
    onDragMove: onMove,
    onDragEnd: vi.fn(),
  });
  return (
    <div {...dragHandlers}>
      <p>제목</p>
      <button type="button">버튼</button>
    </div>
  );
}

function drag(element: HTMLElement) {
  fireEvent.pointerDown(element, { button: 0, clientY: 100, pointerId: 1 });
  fireEvent.pointerMove(element, { clientY: 140, pointerId: 1 });
  fireEvent.pointerUp(element, { clientY: 140, pointerId: 1 });
}

describe('useSheetDrag', () => {
  it('제목을 끌면 움직인 거리를 전하고, 버튼에서 시작하면 전하지 않는다', () => {
    const onMove = vi.fn();
    render(<DragArea allowDrag onMove={onMove} />);

    drag(screen.getByRole('button', { name: '버튼' }));
    expect(onMove).not.toHaveBeenCalled();

    drag(screen.getByText('제목'));
    expect(onMove).toHaveBeenCalledWith(40);
  });

  it('끌기 시작을 거절하면 움직임을 전하지 않는다', () => {
    const onMove = vi.fn();
    render(<DragArea allowDrag={false} onMove={onMove} />);

    drag(screen.getByText('제목'));

    expect(onMove).not.toHaveBeenCalled();
  });
});
