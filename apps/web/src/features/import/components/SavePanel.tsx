'use client';

/**
 * 가져오기 탭 아래의 링크 담기 영역 — 시안 `IMPORT-01 가져오기 탭 · 저장 중 · 저장 실패` · `IMPORT-03 저장 성공` 의 바닥 시트 모양.
 * 탭 화면에 늘 붙어 있는 영역이라 닫지 않는다(PRD 4-1 "저장 시트를 열지 않는다"). 손잡이를 누르거나 끌면 손잡이만 남기고 접었다 편다.
 * 위 모서리 12 · 그림자 `Spread/Medium` · 손잡이(36 × 4) · 제목 `Heading 2/Bold` · '남은 횟수' · 입력 묶음 · [링크 담기].
 * 입력 · 저장 흐름은 컬렉션 링크로 담기 시트(`SaveLinkSheet`)와 같이 쓰는 `SaveLinkForm` 이 맡는다.
 * 접으면 시안 `IMPORT-04 · 정리 현황 · 바텀시트 접음`(2982:44966)대로 손잡이 아래 빈 칸 34 를 남긴다.
 *
 * 모션은 바텀시트 공용(`bottom-sheet/utils.ts`, 디자인 답변 2026-12-10 "딤 없는 바텀시트지만 모션과 드래그가 필요"):
 * 접고 펼 때 본문 칸 높이가 펼침 ↔ 접힘(34) 사이를 움직인다 — 펼침은 여는 모션, 접힘은 닫는 모션.
 * 손잡이 · 제목 줄을 잡고 끌면 높이가 손가락을 따라가고, 놓을 때 30% 넘게 끌었거나 빠르게 쓸었으면 반대 자리로, 아니면 제자리로 붙는다.
 * 움직이는 동안만 본문을 보이고, 접힘으로 끝나면 지금처럼 숨겨 키보드 · 화면 낭독기가 닿지 않게 한다.
 */
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { useSheetDrag } from '@/components/bottom-sheet/useSheetDrag';
import {
  canAnimateSheet,
  SHEET_CLOSE_MOTION,
  SHEET_OPEN_MOTION,
  SHEET_SETTLE_MOTION,
  shouldSettleAway,
} from '@/components/bottom-sheet/utils';
import { SaveLimitLabel } from '@/features/import/components/SaveLimitLabel';
import { SaveLinkForm } from '@/features/import/components/SaveLinkForm';
import { SheetHandle } from '@/features/import/components/SheetHandle';
import { cn } from '@/lib/cn';

/** 접었을 때 손잡이 아래 빈 칸 높이(px) — 아래 `h-[34px]` 와 같은 시안 값 */
const COLLAPSED_SPACE_PX = 34;

interface SavePanelProps {
  /** 새로 저장했을 때 — 목록 맨 위 카드는 쿼리 훅이 붙인다 */
  onSaved: () => void;
  /** 입력 칸 아래에 그리지 않는 실패(연결 끊김 · 알 수 없는 오류 등) */
  onSaveFailed: () => void;
  /** 동의를 철회해 저장할 수 없을 때 — 화면이 안내 창을 띄운다 */
  onConsentRequired: () => void;
  /** 이미 저장한 링크 팝업의 [보러가기](컬렉션에 없는 저장물) — 화면이 목록을 전체로 바꾼다 */
  onViewImportList: () => void;
}

export function SavePanel({
  onSaved,
  onSaveFailed,
  onConsentRequired,
  onViewImportList,
}: SavePanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  // 접고 펴는 중(끄는 중 포함) — 이동안은 접힘 쪽이어도 본문을 그려 높이를 움직인다
  const [moving, setMoving] = useState(false);
  const bodyId = useId();
  const titleId = useId();
  const areaRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<Animation | null>(null);
  // 가려는 자리 — 움직이는 중에 다시 누르면 이것의 반대로 간다
  const targetCollapsedRef = useRef(false);
  // 끌기 시작 때 잰 높이들
  const dragRef = useRef({ startHeight: 0, expandedHeight: 0 });

  // 움직이던 것을 멈추고 지금 높이를 돌려준 뒤, 본문을 그려 둔다
  const beginMove = (area: HTMLDivElement) => {
    const height = area.getBoundingClientRect().height;
    if (animationRef.current !== null) animationRef.current.cancel();
    animationRef.current = null;
    flushSync(() => setMoving(true));
    return height;
  };

  const finishMove = (area: HTMLDivElement, nextCollapsed: boolean) => {
    flushSync(() => {
      setCollapsed(nextCollapsed);
      setMoving(false);
    });
    area.style.height = '';
  };

  const moveTo = (
    nextCollapsed: boolean,
    fromHeight: number,
    timing: { duration: number; easing: string },
  ) => {
    const area = areaRef.current;
    const body = bodyRef.current;
    if (!area || !body) return;
    targetCollapsedRef.current = nextCollapsed;
    area.style.height = '';
    if (!canAnimateSheet(area)) {
      finishMove(area, nextCollapsed);
      return;
    }
    const toHeight = nextCollapsed ? COLLAPSED_SPACE_PX : body.scrollHeight;
    // 끝 높이를 붙잡아 두어 상태가 바뀌기 전 한 그림 동안 튀지 않게 한다 — 바뀐 뒤 지운다
    const animation = area.animate(
      [{ height: `${fromHeight}px` }, { height: `${toHeight}px` }],
      { ...timing, fill: 'forwards' },
    );
    animationRef.current = animation;
    animation.finished.then(
      () => {
        animationRef.current = null;
        finishMove(area, nextCollapsed);
        animation.cancel();
      },
      // 다시 누르거나 끌어 멈춘 것 — 새 움직임이 이어 간다
      () => undefined,
    );
  };

  const { dragHandlers, consumeDragClick } = useSheetDrag({
    onDragStart: () => {
      const area = areaRef.current;
      const body = bodyRef.current;
      if (!area || !body) return false;
      const startHeight = beginMove(area);
      dragRef.current = { startHeight, expandedHeight: body.scrollHeight };
      area.style.height = `${startHeight}px`;
      return true;
    },
    onDragMove: (deltaY) => {
      const area = areaRef.current;
      if (!area) return;
      const { startHeight, expandedHeight } = dragRef.current;
      const height = Math.min(
        expandedHeight,
        Math.max(COLLAPSED_SPACE_PX, startHeight - deltaY),
      );
      area.style.height = `${height}px`;
    },
    onDragEnd: handleDragEnd,
  });

  function handleDragEnd(deltaY: number, velocityY: number) {
    const area = areaRef.current;
    if (!area) return;
    const { expandedHeight } = dragRef.current;
    const height = area.getBoundingClientRect().height;
    const startCollapsed = targetCollapsedRef.current;
    // 펼침에서 끌었으면 아래(접힘) 쪽, 접힘에서 끌었으면 위(펼침) 쪽이 반대 자리다
    const towardOther = startCollapsed ? -1 : 1;
    const away = shouldSettleAway({
      moved: startCollapsed
        ? height - COLLAPSED_SPACE_PX
        : expandedHeight - height,
      range: expandedHeight - COLLAPSED_SPACE_PX,
      velocity: velocityY * towardOther,
    });
    const nextCollapsed = away ? !startCollapsed : startCollapsed;
    const leaveTiming = nextCollapsed ? SHEET_CLOSE_MOTION : SHEET_OPEN_MOTION;
    moveTo(nextCollapsed, height, away ? leaveTiming : SHEET_SETTLE_MOTION);
  }

  const handleToggle = () => {
    // 끌어서 정한 것을 끝에 오는 click 이 되돌리지 않게 한다
    if (consumeDragClick()) return;
    const area = areaRef.current;
    if (!area) return;
    const nextCollapsed = !targetCollapsedRef.current;
    const fromHeight = beginMove(area);
    moveTo(
      nextCollapsed,
      fromHeight,
      nextCollapsed ? SHEET_CLOSE_MOTION : SHEET_OPEN_MOTION,
    );
  };

  const bodyHidden = collapsed && !moving;

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-t-12 bg-white shadow-spread-medium"
    >
      <SheetHandle
        collapsed={collapsed}
        controls={bodyId}
        onToggle={handleToggle}
        dragHandlers={dragHandlers}
      />
      <div ref={areaRef} className={cn(moving && 'overflow-hidden')}>
        {/* ⚠️ C-56 예외: 접은 시트의 빈 칸 34 — 시안 칸 이름은 Safe Area 지만 기기 안전 영역은 아래 하단 탭이 비우므로
            기기 값이 아니라 시안 높이 그대로 둔다. 34 는 크기 토큰에 없다 */}
        {bodyHidden && <div aria-hidden="true" className="h-[34px]" />}
        {/* 접으면 손잡이만 남긴다 — 숨긴 칸은 키보드 · 화면 낭독기도 닿지 않는다 */}
        <div ref={bodyRef} id={bodyId} hidden={bodyHidden}>
          {/* 제목 줄도 끄는 자리 — 브라우저가 끌기를 스크롤로 가져가지 않게 touch-none */}
          <div
            {...dragHandlers}
            className="flex h-56 touch-none items-center px-20"
          >
            <h2
              id={titleId}
              className="flex-1 typo-heading-2-bold text-gray-900"
            >
              새로운 링크 담기
            </h2>
            <SaveLimitLabel />
          </div>
          <SaveLinkForm
            onSaved={onSaved}
            onSaveFailed={onSaveFailed}
            onConsentRequired={onConsentRequired}
            onViewImportList={onViewImportList}
            className="px-20 pt-8 pb-12"
          />
        </div>
      </div>
    </section>
  );
}
