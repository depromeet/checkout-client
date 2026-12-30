import { useRef, useState } from 'react';

import {
  leaveModalHistory,
  useModalHistory,
} from '@/components/dialog/useModalHistory';

/**
 * 저장하지 않은 글이 있을 때 뒤로 가기를 막고 나갈지 묻는다 (INSIGHT-05). 화면의 뒤로 가기 · 기기의 뒤로 가기 · 밀어서 뒤로 가기가 모두
 * 방문 기록을 하나 되돌리는 것이라, 창 · 시트처럼 기록 칸을 쥐고 있다가(`useModalHistory`) 걷히면 묻는다.
 * 쓰는 쪽은 `isDirty` 인 동안 칸에 `data-modal-history` 를 달아야 한다 — 위에 뜬 창이 닫힐 때 이 칸까지 걷지 않게.
 * 새로고침하거나 앱을 끄는 것은 막지 않는다 (PRD 4-3 제약).
 */
export function useLeaveGuard(isDirty: boolean, onDiscard: () => void) {
  const [isAsking, setIsAsking] = useState(false);
  const isLeavingRef = useRef(false);

  useModalHistory(isDirty, () => {
    if (isLeavingRef.current) {
      isLeavingRef.current = false;
      onDiscard();
      return;
    }
    // 묻는 창이 떠 있을 때의 뒤로 가기는 그 창만 닫는다 — 창이 스스로 닫힌다
    if (isAsking) return;
    // 막힌 칸은 `useModalHistory` 가 앞으로 가기로 되돌린다. 되돌아온 뒤에 창을 띄워야 창이 그 칸을 이어 쓴다 —
    // 먼저 띄우면 누르지 않고 쌓은 칸이 돼 Android 가 뒤로 가기에서 건너뛴다
    window.addEventListener('popstate', () => setIsAsking(true), {
      once: true,
    });
  });

  return {
    isAsking,
    keepWriting: () => setIsAsking(false),
    /** 쓰던 글을 버리고 나간다 — 쥔 칸을 걷은 뒤 `navigate` 를 부른다 */
    leave: (navigate: () => void) => {
      isLeavingRef.current = true;
      leaveModalHistory(navigate);
    },
  };
}
