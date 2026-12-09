'use client';

/**
 * 컬렉션 토스트를 화면 아래에 띄우는 자리 — 삭제 결과(`CollectionDeleteToast`)와 상세의 메모 · 카테고리 알림이 같이 쓴다.
 * 시안 Toast 공통 규칙(2981:22855): 하단 기준선(화면 아래에 고정된 요소 중 가장 위 요소의 윗변)에서 16 위,
 * 고정 요소가 없으면 안전 영역 위 16. 1.5초 보이고, 등장 220ms ease-out(아래 12 → 0 · 투명 → 불투명) · 퇴장 160ms ease-in(→ 투명).
 * 고정 요소는 `data-bottom-bar` 를 단다 — 하단 탭, 상세 [원문 보기] 칸.
 * 새 토스트는 부르는 쪽이 `key` 를 바꿔 처음부터 다시 센다. 다 보이면 `onDone` 으로 알린다
 */
import { type ReactNode, useEffect, useEffectEvent, useState } from 'react';

import { cn } from '@/lib/cn';

const TOAST_DURATION_MS = 1500;
const TOAST_EXIT_MS = 160;
const TOAST_GAP_PX = 16;

interface CollectionFloatingToastProps {
  /** 퇴장 모션까지 끝나면 부른다 — 부르는 쪽이 토스트를 내린다 */
  onDone: () => void;
  children: ReactNode;
}

/**
 * 화면 아래 고정 요소 중 가장 위 요소의 윗변이 화면 아래에서 떨어진 거리. 없으면 null.
 * 숨은(크기 0) 요소는 뺀다 — 입력 중 숨긴 하단 탭(`AppBottomNav`)은 윗변이 0 으로 재어진다
 */
function bottomBarHeight() {
  const tops = [...document.querySelectorAll('[data-bottom-bar]')]
    .map((bar) => bar.getBoundingClientRect())
    .filter((rect) => rect.height > 0)
    .map((rect) => rect.top);
  return tops.length === 0 ? null : window.innerHeight - Math.min(...tops);
}

export function CollectionFloatingToast({
  onDone,
  children,
}: CollectionFloatingToastProps) {
  const [leaving, setLeaving] = useState(false);
  const [barHeight, setBarHeight] = useState<number | null>(null);
  // 부르는 쪽이 그릴 때마다 새 함수를 넘겨도 센 시간을 처음으로 되돌리지 않게
  const handleDone = useEffectEvent(onDone);

  // 보이는 1.5초가 지나면 퇴장 모션, 모션이 끝나면 닫는다
  useEffect(() => {
    const timeout = window.setTimeout(
      () => (leaving ? handleDone() : setLeaving(true)),
      leaving ? TOAST_EXIT_MS : TOAST_DURATION_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [leaving]);

  // 떠 있는 동안 하단 기준선을 잰다 — 화면을 옮기거나 안내가 붙으면 고정 요소가 바뀌어 DOM 변화 · 창 크기 변화마다 다시 잰다.
  // 하단 탭은 입력칸 포커스로 DOM 변화 없이 숨었다 나타나 포커스가 옮겨질 때도 다시 잰다
  useEffect(() => {
    const measure = () => setBarHeight(bottomBarHeight());
    const frame = window.requestAnimationFrame(measure);
    const observer = new MutationObserver(measure);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', measure);
    document.addEventListener('focusin', measure);
    document.addEventListener('focusout', measure);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', measure);
      document.removeEventListener('focusin', measure);
      document.removeEventListener('focusout', measure);
    };
  }, []);

  return (
    <div
      className={cn(
        'pointer-events-none fixed inset-x-0 z-10 mx-auto max-w-md px-20 transition-[translate,opacity] duration-220 ease-out starting:translate-y-12 starting:opacity-0',
        leaving && 'opacity-0 duration-160 ease-in',
      )}
      // 하단 기준선은 화면마다 달라 그때 잰 값으로 둔다(토큰 값이 아니다)
      style={{
        bottom:
          barHeight === null
            ? `calc(${TOAST_GAP_PX}px + env(safe-area-inset-bottom))`
            : barHeight + TOAST_GAP_PX,
      }}
    >
      {children}
    </div>
  );
}
