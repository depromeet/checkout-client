import { useEffect, useRef, useState } from 'react';

import {
  leaveModalHistory,
  useModalHistory,
} from '@/components/dialog/useModalHistory';
import { useBlockEdgeSwipe } from '@/lib/useBlockEdgeSwipe';

/** 위에 열린 시트 · 창 · 메뉴. 묻는 창도 여기에 든다 */
const OPEN_ABOVE_SELECTOR = 'dialog[open], [role="menu"]';

/**
 * 쓰기를 끝내고 기록 칸을 더 쥐는 시간. 걷는 되돌리기는 늦게 끝나(아이폰 시뮬레이터에서 약 70ms), 쓰기를 끝내자마자 걷으면
 * 같은 손짓으로 누른 것과 엇갈린다 — 방금 연 시트 · 메뉴가 도로 닫히고, 사파리는 되돌리기 둘을 하나로 합쳐 위 막대의 뒤로 가기가 듣지 않는다
 */
const RELEASE_DELAY_MS = 300;

interface LeaveGuard {
  /** 쓰는 중인가 — 한 번 고치면 쓰기를 끝낼 때까지 칸을 쥔다 */
  isEditing: boolean;
  /** 저장하지 않은 글이 있나 — 있을 때만 묻는다 */
  isDirty: boolean;
  /** 그 글을 저장하는 중인가 — 뒤로 가도 묻지 않고 나간다 */
  isSaving: boolean;
  /** 저장물을 지우는 중인가 — 물을 것이 없어 바로 칸을 놓는다 */
  isDeleting: boolean;
  /** 쓰던 글을 버린다 */
  onDiscard: () => void;
  /** 들어오기 전 화면으로 돌아간다 */
  onLeave: () => void;
}

/**
 * 저장하지 않은 글이 있을 때 뒤로 가기를 막고 나갈지 묻는다 (INSIGHT-05). 화면의 뒤로 가기 · 기기의 뒤로 가기 · 밀어서 뒤로 가기가 모두
 * 방문 기록을 하나 되돌리는 것이라, 창 · 시트처럼 기록 칸을 쥐고 있다가(`useModalHistory`) 걷히면 묻는다.
 * 글이 저장된 것과 같아져도 쓰기를 끝낼 때까지 쥔다 — 아이폰 한글 키보드는 "ㅎ" 을 지우고 "하" 를 넣어 그 틈에 한 번 같아진다.
 * 그때 걷으면 늦게 끝난 되돌리기를 사용자가 누른 뒤로 가기로 알고 묻는다.
 * 쓰는 쪽은 `isGuarded` 인 동안 칸에 `data-modal-history` 를 달아야 한다 — 위에 뜬 창이 닫힐 때 이 칸까지 걷지 않게.
 * 아이폰 앱의 왼쪽 끝 밀기는 묻지 않고 막는다 — 화면이 밀려 나가다 돌아온 뒤에 창이 떠 어색하다(#538). 위 막대의 뒤로 가기는 눌리게 둔다.
 * 새로고침하거나 앱을 끄는 것은 막지 않는다 (PRD 4-3 제약).
 */
export function useLeaveGuard({
  isEditing,
  isDirty,
  isSaving,
  isDeleting,
  onDiscard,
  onLeave,
}: LeaveGuard) {
  const [isAsking, setIsAsking] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const isLeavingRef = useRef(false);
  const isGuarded = isHolding && !isDeleting;

  if (isDirty && !isHolding) setIsHolding(true);
  useEffect(() => {
    if (isEditing || !isHolding) return;
    const timer = window.setTimeout(
      () => setIsHolding(false),
      RELEASE_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [isEditing, isHolding]);

  /** 나갈 때는 더 쥐지 않는다 — 쥐고 있으면 `useModalHistory` 가 걷힌 칸으로 되돌아가 나가지 못한다 */
  const discard = () => {
    setIsHolding(false);
    onDiscard();
  };

  // 칸이 걷히면 브라우저가 칸을 쌓던 때의 스크롤 자리로 되돌린다 — 쓰는 동안 스크롤했거나 칸이 길어졌으면 화면이 튄다.
  // 되돌릴지는 돌아갈 기록이 쥐고 있어, 칸을 쌓기 전에 끄고 다 걷힌 뒤에 켠다(C-18 스크롤)
  useEffect(() => {
    if (!isGuarded) return;
    window.history.scrollRestoration = 'manual';
    return () => {
      const restore = () => {
        window.history.scrollRestoration = 'auto';
      };
      window.addEventListener('popstate', () => window.setTimeout(restore), {
        once: true,
      });
    };
  }, [isGuarded]);

  useBlockEdgeSwipe(isGuarded, { keepsHeaderTap: true });
  useModalHistory(isGuarded, () => {
    if (isLeavingRef.current) {
      isLeavingRef.current = false;
      discard();
      return;
    }
    // 위에 열린 것이 있으면 뒤로 가기는 그것만 닫는다 — 그것이 스스로 닫힌다
    if (document.querySelector(OPEN_ABOVE_SELECTOR) !== null) return;
    // 저장하는 중이거나 쓴 글을 되돌려 놓았으면 묻지 않고 나간다. 저장하는 동안에도 칸은 쥐고 있는다 —
    // 걷었다 다시 쌓으면, 바로 실패했을 때 늦게 온 되돌리기가 방금 뜬 창을 닫거나 다시 묻는다
    if (isSaving || !isDirty) {
      discard();
      onLeave();
      return;
    }
    // 막힌 칸은 `useModalHistory` 가 앞으로 가기로 되돌린다. 되돌아온 뒤에 창을 띄워야 창이 그 칸을 이어 쓴다 —
    // 먼저 띄우면 누르지 않고 쌓은 칸이 돼 Android 가 뒤로 가기에서 건너뛴다
    window.addEventListener('popstate', () => setIsAsking(true), {
      once: true,
    });
  });

  return {
    isGuarded,
    isAsking,
    keepWriting: () => setIsAsking(false),
    /** 쓰던 글을 버리고 나간다 — 쥔 칸을 걷은 뒤 돌아간다 */
    leave: () => {
      isLeavingRef.current = true;
      leaveModalHistory(onLeave);
    },
  };
}
