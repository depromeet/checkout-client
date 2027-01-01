import { useRef, useState } from 'react';

import {
  leaveModalHistory,
  useModalHistory,
} from '@/components/dialog/useModalHistory';
import { useBlockEdgeSwipe } from '@/lib/useBlockEdgeSwipe';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

/**
 * 나가기 전에 확인 창을 띄운다 — 왼쪽 위 뒤로 가기와 기기 뒤로 가기가 같게 움직인다 (PRD 예외 "링크를 찾거나 고르는 중에 나가려고 함").
 * 지키는 동안 창처럼 방문 기록 칸을 쥐어, 기기 뒤로 가기가 화면을 넘기지 않고 여기로 온다(`useModalHistory`).
 * 쓰는 화면은 지키는 동안 `data-modal-history` 를 단다 — 없으면 확인 창을 닫을 때 이 화면의 칸까지 걷힌다. 화면이 숨으면 떼어야 한다.
 * iOS 앱의 왼쪽 끝 밀기는 뒤 화면이 따라 밀려 막는다. 왼쪽 위 뒤로 가기만 눌리게 두고, 사이트 줄 · [담기]의 왼쪽 끝은 눌리지 않는다.
 */
export function useExitGuard(
  isGuarded: boolean,
  leave: () => void,
  /** 지키는 화면에 확인 창 말고 다른 창이 떠 있는지 */
  isOtherDialogOpen = false,
) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  // 나가기로 걷는 칸의 뒤로 가기인지 — 그리기 전에 올 수 있어 state 로 보지 않는다
  const isLeavingRef = useRef(false);

  const handleBack = () => {
    if (isLeavingRef.current) {
      setIsLeaving(true);
      return;
    }
    // 창이 떠 있으면 그 창이 스스로 닫힌다
    if (isConfirmOpen || isOtherDialogOpen) return;
    // 걷힌 칸으로 되돌아온 뒤에 연다 — 먼저 열면 창이 칸을 새로 쌓는데, 누르지 않고 쌓은 칸은 크롬이 뒤로 가기에서 건너뛴다
    window.addEventListener('popstate', () => setIsConfirmOpen(true), {
      once: true,
    });
  };
  useModalHistory(isGuarded && !isLeaving, handleBack);
  // 나간 뒤 앞으로 가기로 돌아오면 상태가 남아 있어, 숨길 때 되돌려 다시 지킨다
  useCloseOnHide(() => {
    isLeavingRef.current = false;
    setIsLeaving(false);
  });
  useBlockEdgeSwipe(isGuarded, { keepsHeaderTap: true });

  /** 묻지 않고 떠난다 — 쥐고 있던 방문 기록 칸을 걷은 뒤 `go` 로 옮긴다 */
  const leaveWith = (go: () => void) => {
    isLeavingRef.current = true;
    leaveModalHistory(go);
  };

  return {
    isConfirmOpen,
    setIsConfirmOpen,
    /** 왼쪽 위 뒤로 가기 — 지키는 중이면 묻고, 아니면 바로 나간다 */
    requestLeave: () => {
      if (isGuarded) setIsConfirmOpen(true);
      else leave();
    },
    /** 확인 창의 [나가기] */
    confirmLeave: () => leaveWith(leave),
    leaveWith,
    /** 이미 떠나는 중인지 — 그리기 전에 또 눌러도 안다 */
    hasLeft: () => isLeavingRef.current,
  };
}
