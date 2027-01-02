'use client';

/**
 * 토스트를 화면 아래에 띄우는 자리 — 컬렉션 알림들 · 로그인 실패 · 앱의 바깥 링크 실패 안내(`OpenLinkFailedToast`)가 같이 쓴다.
 * 시안 Toast 공통 규칙(2981:22855): 하단 기준선(화면 아래에 고정된 요소 중 가장 위 요소의 윗변)에서 16 위,
 * 고정 요소가 없으면 안전 영역 위 16. 시간 · 움직임은 `ToastMotion` 이 맡는다.
 * 고정 요소는 `data-bottom-bar` 를 단다 — 하단 탭, 상세 [보러가기] 칸, 채팅 입력 묶음.
 * 새 토스트는 부르는 쪽이 `key` 를 바꿔 처음부터 다시 센다. 다 보이면 `onDone` 으로 알린다
 */
import { type ReactNode, useEffect, useState } from 'react';

import { ToastMotion } from '@/components/toast/ToastMotion';
import { bottomBarHeight } from '@/lib/bottom-bar';

const TOAST_GAP_PX = 16;

interface FloatingToastProps {
  /** 퇴장 모션까지 끝나면 부른다 — 부르는 쪽이 토스트를 내린다 */
  onDone: () => void;
  /** 떠 있는 시간 — 비우면 시안 Toast 시간(`ToastMotion`) */
  durationMs?: number;
  children: ReactNode;
}

export function FloatingToast({
  onDone,
  durationMs,
  children,
}: FloatingToastProps) {
  const [barHeight, setBarHeight] = useState<number | null>(null);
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
    <ToastMotion
      onDone={onDone}
      durationMs={durationMs}
      className="pointer-events-none fixed inset-x-0 z-10 mx-auto max-w-md px-20"
      // 하단 기준선은 화면마다 달라 그때 잰 값으로 둔다(토큰 값이 아니다)
      style={{
        bottom:
          barHeight === null
            ? `calc(${TOAST_GAP_PX}px + env(safe-area-inset-bottom))`
            : barHeight + TOAST_GAP_PX,
      }}
    >
      {children}
    </ToastMotion>
  );
}
