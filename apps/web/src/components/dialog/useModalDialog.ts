'use client';

import { type SyntheticEvent, useEffect, useEffectEvent, useRef } from 'react';

import { useModalHistory } from '@/components/dialog/useModalHistory';
import { useBlockEdgeSwipe } from '@/lib/useBlockEdgeSwipe';

/** 여닫을 때의 움직임 — `BottomSheet` 가 준다. 없으면 바로 열고 닫는다(`Dialog`) */
export interface ModalDialogMotion {
  /** showModal 바로 뒤 — 여는 모션, 첫 포커스를 옮길 곳이 따로 있으면 여기서 */
  enter: (dialog: HTMLDialogElement) => void;
  /** close 하기 전 — 돌려준 모션이 끝나면 닫는다. null 이면 바로 닫는다 */
  exit: (dialog: HTMLDialogElement) => Animation | null;
}

const NO_MOTION: ModalDialogMotion = {
  enter: () => undefined,
  exit: () => null,
};

/** 닫기 모션이 도는 중인 창 표시(`data-modal-closing`) */
const CLOSING_DATA_KEY = 'modalClosing';

/**
 * 네이티브 `<dialog>` 를 부모의 `open` 에 맞춰 모달로 열고 닫는다(`Dialog` · `BottomSheet` 공용).
 * 모달로 열면 브라우저가 바깥을 못 누르게 막고 포커스를 안에 가두며, Esc 는 `cancel` 로 와서 `onOpenChange(false)` 를 부른다 —
 * 실제로 닫는 일은 부모가 `open` 을 내릴 때 한다(C-22). 브라우저가 직접 닫으면 `close` 로 와서 부모에게 같이 알린다.
 * 부모가 닫기를 막는 동안(담는 중 · 탈퇴 요청 중) 브라우저가 닫아 버리면 다시 연다 — Android Chrome 은 뒤로 가기를 거듭 누르면 `cancel` 을 막아도 닫는다(#387).
 * `motion` 을 주면(`BottomSheet`) 연 뒤 여는 모션을 돌리고, 닫을 때는 닫는 모션이 끝난 뒤 `close()` 한다 — 그사이 다시 열리면 모션을 멈추고 열린 채 둔다.
 *
 * 휴대폰 뒤로 가기가 페이지 대신 열린 창을 닫도록 방문 기록 칸은 `useModalHistory` 가 맡는다 — 칸 규칙은 그 훅에 있다.
 * iOS 앱에서는 열려 있는 동안 왼쪽 끝을 밀어 뒤로 가는 것을 막는다(`useBlockEdgeSwipe`).
 * 닫히는 모션 중인 창은 `data-modal-closing` 으로 표시해 칸을 넘겨받을 창으로 세지 않게 한다.
 */
export function useModalDialog(
  open: boolean,
  onOpenChange: (open: boolean) => void,
  motion: ModalDialogMotion = NO_MOTION,
) {
  const ref = useRef<HTMLDialogElement>(null);
  // 도는 중인 닫기 모션 — 그사이 다시 열리면 멈춘다
  const exitRef = useRef<Animation | null>(null);
  // 브라우저가 닫은 창을 다시 여는 타이머 — 부모가 닫으면 효과 정리가 취소한다
  const reopenTimerRef = useRef<number | undefined>(undefined);
  const enter = useEffectEvent(motion.enter);
  const exit = useEffectEvent(motion.exit);

  // 브라우저 dialog API 와 맞추는 일이라 효과에서 한다(C-18)
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (exitRef.current !== null) exitRef.current.cancel();
      exitRef.current = null;
      delete dialog.dataset[CLOSING_DATA_KEY];
      if (!dialog.open) {
        dialog.showModal();
        enter(dialog);
      }
      return () => window.clearTimeout(reopenTimerRef.current);
    }
    if (!dialog.open || exitRef.current !== null) return;
    const animation = exit(dialog);
    if (animation === null) {
      dialog.close();
      return;
    }
    // 모션이 끝날 때까지 dialog 는 열려 있다 — 닫히는 중인 창은 칸을 넘겨받을 창으로 세지 않게 표시한다
    dialog.dataset[CLOSING_DATA_KEY] = '';
    exitRef.current = animation;
    animation.finished.then(
      () => {
        exitRef.current = null;
        delete dialog.dataset[CLOSING_DATA_KEY];
        dialog.close();
        // 끝 모습을 붙잡아 둔(fill) 모션을 지워 다음에 열 때 처음 모습에서 시작하게 한다
        animation.cancel();
      },
      // 다시 열려 멈춘 것 — 할 일이 없다
      () => undefined,
    );
  }, [open]);

  useModalHistory(open, () => onOpenChange(false));
  useBlockEdgeSwipe(open);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onOpenChange(false);
  };

  // 브라우저가 부모 모르게 닫은 경우(`method="dialog"` 폼 등) — 부모는 아직 open 이라 다시 열 수 없게 되므로 알린다
  const handleClose = () => {
    if (!open) return;
    onOpenChange(false);
    // 부모가 닫기를 막았으면 화면에서만 사라진 채 남는다 — 부모가 그린 다음에 보고 다시 연다
    window.clearTimeout(reopenTimerRef.current);
    reopenTimerRef.current = window.setTimeout(() => {
      const dialog = ref.current;
      if (dialog === null || dialog.open) return;
      dialog.showModal();
      // showModal 은 첫 입력칸에 포커스를 준다 — 키보드가 올라오지 않게 창 자체로 옮긴다
      dialog.focus({ preventScroll: true });
    });
  };

  return { ref, handleCancel, handleClose };
}
