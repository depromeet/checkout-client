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
 * 시트 손잡이 · 윗부분 끌기 — `BottomSheet` 가 쓴다.
 * 누른 요소에 포인터를 붙잡아(setPointerCapture) 손가락이 요소 밖으로 나가도 따라간다. 받는 요소에는 `touch-none` 을 걸어
 * 브라우저가 끌기를 스크롤로 가져가지 않게 한다. 버튼 · 입력칸에서 시작한 누르기는 끌기로 보지 않는다.
 */
export function useSheetDrag({
  onDragStart,
  onDragMove,
  onDragEnd,
}: SheetDragCallbacks) {
  const startY = useRef<number | null>(null);
  const dragging = useRef(false);
  const samples = useRef<DragSample[]>([]);

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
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
  };

  // 브라우저가 제스처를 가져가면(시스템 제스처 등) 움직이지 않은 것으로 끝내 제자리로 돌린다
  const handlePointerCancel = () => {
    const wasDragging = dragging.current;
    startY.current = null;
    dragging.current = false;
    if (wasDragging) onDragEnd(0, 0);
  };

  return {
    dragHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
    },
  };
}

/** 누른 곳이 끌기를 시작할 수 있는 곳인가 — 버튼 · 링크 · 입력칸은 제 일을 하게 둔다 */
function isDragOrigin(event: PointerEvent<HTMLElement>) {
  if (!(event.target instanceof Element)) return false;
  const interactive = event.target.closest(
    'button, a, input, textarea, select, [role="button"]',
  );
  return interactive === null;
}

function velocityOf(samples: DragSample[], event: PointerEvent<HTMLElement>) {
  const first = samples.at(0);
  if (first === undefined) return 0;
  const elapsed = event.timeStamp - first.time;
  if (elapsed <= 0) return 0;
  return (event.clientY - first.y) / elapsed;
}
