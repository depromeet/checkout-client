'use client';

/**
 * 열린 바텀시트 바로 위에 띄우는 토스트 자리 — 시안 Toast 공통 규칙(2981:22855)처럼 아래에 고정된 요소(시트)의 윗변에서 16 위,
 * 등장 220ms ease-out(아래 12 → 0 · 투명 → 불투명) · 퇴장 160ms ease-in(→ 투명). 화면 토스트(`CollectionFloatingToast`)와 같은 모션이다.
 * 모달 시트 밖에 그리면 딤 뒤에 가리고 화면 낭독기도 읽지 못해 시트 안(`BottomSheet` 의 children)에 그린다 — `fixed` 라 시트 안 자리는 밀지 않는다.
 * 시트를 끄는 동안은 시트의 transform 때문에 잠깐 보이지 않는다. 다 보이면 `onDone` 으로 알린다.
 */
import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { cn } from '@/lib/cn';

/** 떠 있는 시간 — 링크 담기 실패와 같다 */
const TOAST_DURATION_MS = 3_000;
const TOAST_EXIT_MS = 160;
const TOAST_GAP_PX = 16;

interface SheetToastProps {
  /** 퇴장 모션까지 끝나면 부른다 — 부르는 쪽이 토스트를 내린다 */
  onDone: () => void;
  children: ReactNode;
}

export function SheetToast({ onDone, children }: SheetToastProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  // 부르는 쪽이 그릴 때마다 새 함수를 넘겨도 센 시간을 처음으로 되돌리지 않게
  const handleDone = useEffectEvent(onDone);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => (leaving ? handleDone() : setLeaving(true)),
      leaving ? TOAST_EXIT_MS : TOAST_DURATION_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [leaving]);

  // 시트 높이는 메모 안내 · 키보드로 바뀌어 그때마다 다시 잰다. 처음 보이기 전에 자리를 잡게 레이아웃 효과에서 한다
  useLayoutEffect(() => {
    const toast = ref.current;
    const sheet = toast === null ? null : toast.closest('dialog');
    if (toast === null || sheet === null) return;
    const place = () => {
      // 시트가 올라오는 중에 떠도 다 올라온 자리에 맞추게, 움직임(transform)이 섞이는 getBoundingClientRect 대신 쓴다
      const top = sheet.offsetTop - TOAST_GAP_PX - toast.offsetHeight;
      // 키보드가 올라와 시트 위가 좁으면 화면 밖으로 나가지 않게 위에 붙인다
      toast.style.top = `${Math.max(top, TOAST_GAP_PX)}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(sheet);
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        'pointer-events-none fixed inset-x-0 z-10 mx-auto max-w-md px-20 transition-[translate,opacity] duration-220 ease-out starting:translate-y-12 starting:opacity-0',
        leaving && 'opacity-0 duration-160 ease-in',
      )}
    >
      {children}
    </div>
  );
}
