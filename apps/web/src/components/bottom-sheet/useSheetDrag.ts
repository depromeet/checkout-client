'use client';

import { type PointerEvent, useRef } from 'react';

import { SHEET_DRAG_SLOP } from '@/components/bottom-sheet/utils';

/** 빠르기는 놓기 직전 이 시간(ms) 안의 움직임으로 잰다 — 손가락을 멈췄다 떼면 0 에 가깝게 */
const VELOCITY_WINDOW_MS = 100;

interface DragSample {
  y: number;
  time: number;
}

interface SheetDragCallbacks {
  /** 누르기가 끌기로 바뀐 순간 — 움직일 준비(크기 재기 등)를 한다. false 를 돌려주면 이번 누르기는 끌지 않는다(닫히는 중인 시트 등) */
  onDragStart: () => boolean;
  /** 끄는 중 — `deltaY` 는 누른 곳에서 아래로 움직인 거리(px, 위로는 음수) */
  onDragMove: (deltaY: number) => void;
  /** 손을 뗐다 — `velocityY` 는 놓기 직전 아래로 움직이던 빠르기(px/ms, 위로는 음수) */
  onDragEnd: (deltaY: number, velocityY: number) => void;
}

/**
 * 시트 손잡이 · 윗부분 끌기 — 바텀시트 두 종류(모달 `BottomSheet` · 가져오기 담기 영역)가 같이 쓴다.
 * 누른 요소에 포인터를 붙잡아(setPointerCapture) 손가락이 요소 밖으로 나가도 따라간다. 받는 요소에는 `touch-none` 을 걸어
 * 브라우저가 끌기를 스크롤로 가져가지 않게 한다. 버튼 · 입력칸에서 시작한 누르기는 끌기로 보지 않는다(손잡이 버튼은 `dragHandle` 로 예외).
 * `consumeDragClick` — 마우스로 끌면 끝에 click 도 온다. 끌기 바로 뒤의 click 이면 true 를 돌려주어, 손잡이 누르기(접기 · 펴기)가 끌어서 정한 것을 되돌리지 않게 한다.
 */
export function useSheetDrag({
  onDragStart,
  onDragMove,
  onDragEnd,
}: SheetDragCallbacks) {
  const startY = useRef<number | null>(null);
  const dragging = useRef(false);
  const samples = useRef<DragSample[]>([]);
  // 터치로 끌면 click 이 오지 않아 표시가 남으므로, 누르기를 시작할 때마다 끈다
  const draggedSinceDown = useRef(false);

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    draggedSinceDown.current = false;
    if (event.button !== 0) return;
    if (!isDragOrigin(event)) return;
    startY.current = event.clientY;
    dragging.current = false;
    samples.current = [{ y: event.clientY, time: event.timeStamp }];
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const start = startY.current;
    if (start === null) return;
    const deltaY = event.clientY - start;
    if (!dragging.current) {
      if (Math.abs(deltaY) <= SHEET_DRAG_SLOP) return;
      if (!onDragStart()) {
        startY.current = null;
        return;
      }
      dragging.current = true;
      draggedSinceDown.current = true;
    }
    samples.current = [
      ...samples.current.filter(
        (sample) => event.timeStamp - sample.time <= VELOCITY_WINDOW_MS,
      ),
      { y: event.clientY, time: event.timeStamp },
    ];
    onDragMove(deltaY);
  };

  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    const start = startY.current;
    startY.current = null;
    if (start === null || !dragging.current) return;
    dragging.current = false;
    onDragEnd(event.clientY - start, velocityOf(samples.current, event));
    // 끝에 오는 click 만 넘기고 표시를 지운다 — 터치로 끌거나 손잡이 밖(제목 줄)에서 끌면 click 이 오지 않아,
    // 남겨 두면 다음 키보드 Enter 가 끌기 끝의 click 으로 오인되어 무시된다. click 은 pointerup 과 같은 작업 안에서 오므로 한 틱 뒤에 지운다
    setTimeout(() => {
      draggedSinceDown.current = false;
    }, 0);
  };

  // 브라우저가 제스처를 가져가면(시스템 제스처 등) 움직이지 않은 것으로 끝내 제자리로 돌린다
  const handlePointerCancel = () => {
    const wasDragging = dragging.current;
    startY.current = null;
    dragging.current = false;
    if (wasDragging) onDragEnd(0, 0);
  };

  const consumeDragClick = () => {
    const dragged = draggedSinceDown.current;
    draggedSinceDown.current = false;
    return dragged;
  };

  return {
    dragHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
    },
    consumeDragClick,
  };
}

/** 누른 곳이 끌기를 시작할 수 있는 곳인가 — 버튼 · 링크 · 입력칸은 제 일을 하게 둔다. 손잡이 버튼은 `data-sheet-drag-handle` 로 연다 */
function isDragOrigin(event: PointerEvent<HTMLElement>) {
  if (!(event.target instanceof Element)) return false;
  const interactive = event.target.closest(
    'button, a, input, textarea, select, [role="button"]',
  );
  if (interactive === null) return true;
  return interactive.hasAttribute('data-sheet-drag-handle');
}

function velocityOf(samples: DragSample[], event: PointerEvent<HTMLElement>) {
  const first = samples.at(0);
  if (first === undefined) return 0;
  const elapsed = event.timeStamp - first.time;
  if (elapsed <= 0) return 0;
  return (event.clientY - first.y) / elapsed;
}
