'use client';

import { type PointerEvent, useRef } from 'react';

/** 손잡이를 이만큼 넘게 끌어야 접거나 편다 — 이보다 짧으면 누른 것으로 본다 */
const DRAG_THRESHOLD_PX = 24;

interface SheetHandleProps {
  collapsed: boolean;
  /** 접고 펴는 영역의 id */
  controls: string;
  onCollapsedChange: (collapsed: boolean) => void;
}

/** 손잡이 — 누르면 접고 펴고, 아래로 끌면 접고 위로 끌면 편다 */
export function SheetHandle({
  collapsed,
  controls,
  onCollapsedChange,
}: SheetHandleProps) {
  const dragStartY = useRef<number | null>(null);
  // 마우스로 끌면 끝에 click 도 온다 — 끌어서 정한 것을 누르기가 되돌리지 않게 한 번 넘긴다.
  // 터치로 끌면 click 이 오지 않아 표시가 남으므로, 누르기를 시작할 때마다 끈다
  const skipClick = useRef(false);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    skipClick.current = false;
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const start = dragStartY.current;
    dragStartY.current = null;
    if (start === null) return;
    const delta = event.clientY - start;
    if (Math.abs(delta) < DRAG_THRESHOLD_PX) return;
    skipClick.current = true;
    onCollapsedChange(delta > 0);
  };

  const handleClick = () => {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    onCollapsedChange(!collapsed);
  };

  return (
    <button
      type="button"
      aria-label={collapsed ? '링크 담기 영역 펼치기' : '링크 담기 영역 접기'}
      aria-expanded={!collapsed}
      aria-controls={controls}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      // 끌기가 취소되면(브라우저가 제스처를 가져감 등) 시작점을 지워 다음 놓기를 끌기로 보지 않는다
      onPointerCancel={() => {
        dragStartY.current = null;
      }}
      onClick={handleClick}
      className="flex w-full touch-none justify-center rounded-t-12 py-8 focus-visible:outline-2 focus-visible:outline-gray-900"
    >
      <span className="h-4 w-dimension-36 rounded-full bg-gray-200" />
    </button>
  );
}
