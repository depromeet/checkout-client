'use client';

/**
 * 열린 바텀시트 바로 위에 띄우는 토스트 자리 — 시안 Toast 공통 규칙(2981:22855)처럼 아래에 고정된 요소(시트)의 윗변에서 16 위.
 * 움직임은 다른 토스트와 같은 `ToastMotion` 이 맡는다. 링크로 담기 · 이미지로 담기 시트가 같이 쓴다.
 * 모달 시트 밖에 그리면 딤 뒤에 가리고 화면 낭독기도 읽지 못해 시트 안(`BottomSheet` 의 children)에 그린다 — `fixed` 라 시트 안 자리는 밀지 않는다.
 * 시트를 끄는 동안은 시트의 transform 때문에 잠깐 보이지 않는다. 다 보이면 `onDone` 으로 알린다.
 */
import { type ReactNode, useLayoutEffect, useRef } from 'react';

import { ToastMotion } from '@/components/toast/ToastMotion';

/** 떠 있는 시간 — 링크로 담기 실패가 3초이고(PRD 4-1 화면 상태) 이미지로 담기도 같다 */
const TOAST_DURATION_MS = 3_000;
const TOAST_GAP_PX = 16;

interface SheetToastProps {
  /** 퇴장 모션까지 끝나면 부른다 — 부르는 쪽이 토스트를 내린다 */
  onDone: () => void;
  children: ReactNode;
}

export function SheetToast({ onDone, children }: SheetToastProps) {
  const ref = useRef<HTMLDivElement>(null);
  // 시트는 메모 안내로 높이가 바뀌고, 키보드가 열리고 닫히면 높이는 그대로인 채 자리만 옮긴다(globals.css 의 `data-keyboard-open`).
  // 둘 다 그때마다 다시 잰다. 처음 보이기 전에 자리를 잡게 레이아웃 효과에서 한다
  useLayoutEffect(() => {
    const toast = ref.current;
    const sheet = toast === null ? null : toast.closest('dialog');
    if (toast === null || sheet === null) return;
    const place = () => {
      const { top, bottom, marginBottom } = getComputedStyle(sheet);
      // 화면 좌표(getBoundingClientRect) 대신 시트와 같은 기준(`bottom`)으로 잡는다 —
      // iOS 는 키보드가 열린 동안 화면 좌표와 `fixed` 의 기준이 어긋나고, 시트가 올라오는 중에는 움직임(transform)이 섞인다
      const aboveSheet =
        toPx(bottom) + toPx(marginBottom) + sheet.offsetHeight + TOAST_GAP_PX;
      // 키보드가 올라와 시트 위가 좁으면 화면 밖으로 나가지 않게 위에 붙인다. 화면 높이(`100%`)는 CSS 에 맡긴다 —
      // 앱은 키보드가 닫힐 때 웹뷰 높이가 바뀌어, 잰 값으로 두면 옛 높이에 머문다
      const fromTop = toPx(top) + TOAST_GAP_PX + toast.offsetHeight;
      toast.style.bottom = `min(${aboveSheet}px, 100% - ${fromTop}px)`;
    };
    place();
    const sizeObserver = new ResizeObserver(place);
    sizeObserver.observe(sheet);
    const keyboardObserver = new MutationObserver(place);
    keyboardObserver.observe(document.documentElement, {
      attributeFilter: ['data-keyboard-open', 'style'],
    });
    window.addEventListener('resize', place);
    return () => {
      sizeObserver.disconnect();
      keyboardObserver.disconnect();
      window.removeEventListener('resize', place);
    };
  }, []);

  return (
    <ToastMotion
      ref={ref}
      onDone={onDone}
      durationMs={TOAST_DURATION_MS}
      className="pointer-events-none fixed inset-x-0 z-10 mx-auto max-w-md px-20"
    >
      {children}
    </ToastMotion>
  );
}

/** 계산된 길이를 숫자로 — 배치를 하지 않는 환경(jsdom)은 `auto` · 빈 값을 준다 */
function toPx(length: string) {
  const value = Number.parseFloat(length);
  return Number.isNaN(value) ? 0 : value;
}
