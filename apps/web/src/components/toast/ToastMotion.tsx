'use client';

/**
 * 토스트의 시간 · 움직임 — 시안 Toast 공통 규칙(2981:22855). 등장 220ms ease-out(아래 12 → 0 · 투명 → 불투명) · 퇴장 160ms ease-in(→ 투명).
 * `Toast` 는 모양만 그리고 자리는 화면마다 달라, 토스트를 띄우는 곳은 모두 이것으로 감싼다:
 * 화면 아래 `FloatingToast` · 시트 위 `SheetToast` · 채팅 입력창 위 `ChatScreen`.
 * 새 토스트는 부르는 쪽이 `key` 를 바꿔 처음부터 다시 센다.
 */
import {
  type ComponentProps,
  useEffect,
  useEffectEvent,
  useState,
} from 'react';

import { cn } from '@/lib/cn';

/** 떠 있는 시간 — 시안 Toast */
const TOAST_DURATION_MS = 1_500;
/** 떠 있는 시간 — 시안 Snackbar. 오른쪽 버튼을 누를 수 있게 더 길다 */
export const SNACKBAR_DURATION_MS = 3_000;
const TOAST_EXIT_MS = 160;

interface ToastMotionProps extends ComponentProps<'div'> {
  /** 퇴장 모션까지 끝나면 부른다 — 부르는 쪽이 토스트를 내린다 */
  onDone: () => void;
  /** 떠 있는 시간. PRD 가 따로 정한 토스트와 스낵바만 넘긴다 */
  durationMs?: number;
}

export function ToastMotion({
  onDone,
  durationMs = TOAST_DURATION_MS,
  className,
  ...props
}: ToastMotionProps) {
  const [leaving, setLeaving] = useState(false);
  // 부르는 쪽이 그릴 때마다 새 함수를 넘겨도 센 시간을 처음으로 되돌리지 않게
  const handleDone = useEffectEvent(onDone);

  // 보이는 시간이 지나면 퇴장 모션, 모션이 끝나면 닫는다 — 타이머라 효과에서 한다(C-18)
  useEffect(() => {
    const timeout = window.setTimeout(
      () => (leaving ? handleDone() : setLeaving(true)),
      leaving ? TOAST_EXIT_MS : durationMs,
    );
    return () => window.clearTimeout(timeout);
  }, [leaving, durationMs]);

  return (
    <div
      {...props}
      className={cn(
        'animate-toast-enter transition-opacity duration-160 ease-in',
        leaving && 'opacity-0',
        className,
      )}
    />
  );
}
