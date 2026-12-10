'use client';

import { type PointerEventHandler } from 'react';

interface SheetHandleProps {
  collapsed: boolean;
  /** 접고 펴는 영역의 id */
  controls: string;
  onToggle: () => void;
  /** 끌기 — `useSheetDrag` 의 `dragHandlers` */
  dragHandlers: {
    onPointerDown: PointerEventHandler<HTMLElement>;
    onPointerMove: PointerEventHandler<HTMLElement>;
    onPointerUp: PointerEventHandler<HTMLElement>;
    onPointerCancel: PointerEventHandler<HTMLElement>;
  };
}

/** 손잡이 — 누르면 접고 펴고, 끌면 손가락을 따라 움직인다(움직임은 `SavePanel` 이 맡는다) */
export function SheetHandle({
  collapsed,
  controls,
  onToggle,
  dragHandlers,
}: SheetHandleProps) {
  return (
    <button
      type="button"
      aria-label={collapsed ? '링크 담기 영역 펼치기' : '링크 담기 영역 접기'}
      aria-expanded={!collapsed}
      aria-controls={controls}
      // 버튼에서 시작한 누르기도 끌기로 받는다(useSheetDrag)
      data-sheet-drag-handle
      {...dragHandlers}
      onClick={onToggle}
      className="flex w-full touch-none justify-center rounded-t-12 py-8 focus-visible:outline-2 focus-visible:outline-gray-900"
    >
      <span className="h-4 w-dimension-36 rounded-full bg-gray-200" />
    </button>
  );
}
