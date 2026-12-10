'use client';

import { type SyntheticEvent, useEffect, useEffectEvent, useRef } from 'react';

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
 * `motion` 을 주면(`BottomSheet`) 연 뒤 여는 모션을 돌리고, 닫을 때는 닫는 모션이 끝난 뒤 `close()` 한다 — 그사이 다시 열리면 모션을 멈추고 열린 채 둔다.
 *
 * 휴대폰 뒤로 가기(Android 버튼 · 제스처, iOS 왼쪽 끝 밀기)가 페이지 대신 열린 창을 닫도록 방문 기록에 칸을 쌓는다. 기록 규칙:
 * - 칸은 열린 창 수와 상관없이 하나다. 맨 위 기록의 `history.state` 에 표시(`MODAL_HISTORY_KEY`)가 있으면 그것이 우리 칸이고,
 *   열 때 맨 위가 이미 우리 칸이면 새로 쌓지 않고 이어 쓴다 — 엄격 모드가 효과를 두 번 돌려도 칸은 하나이고,
 *   창 → 창으로 넘어갈 때는 앞 창의 칸을 뒤 창이 넘겨받는다.
 * - 뒤로 가기로 우리 칸이 걷히면(popstate) 열린 창을 모두 닫는다.
 * - 버튼 · Esc 로 닫으면 같은 렌더의 효과가 다 돈 뒤(마이크로태스크) 맨 위가 아직 우리 칸이고 열린 창이 하나도 없을 때만 `history.back()` 으로 걷는다.
 *   `back()` 은 비동기라 바로 부르면 같은 렌더에서 열린 다음 창이 그 뒤로 가기를 받아 닫힌다 — 다음 창이 열려 있으면 걷지 않고 넘겨준다.
 * - 창이 열린 채 화면째 사라지면(다른 페이지로 이동 · 탈퇴 완료 화면으로 바뀜) 걷지 않는다 — 걷으면 그 화면이 쌓은 기록과 엇갈려 이동이 취소된다.
 *   창이 열린 채 화면을 옮기는 곳은 `leaveModalHistory` 로 칸을 먼저 걷고 옮긴다.
 * 열린 창 목록을 모듈 변수로 따로 들지 않고(C-27) 브라우저가 이미 가진 상태 — 맨 위 기록의 표시와 열린 `<dialog>` — 만 본다.
 */
export function useModalDialog(
  open: boolean,
  onOpenChange: (open: boolean) => void,
  motion: ModalDialogMotion = NO_MOTION,
) {
  const ref = useRef<HTMLDialogElement>(null);
  // 이 창이 열려 있었는지 — 처음부터 닫힌 채 그려진 창은 칸을 걷지 않는다
  const wasOpenRef = useRef(false);
  // 도는 중인 닫기 모션 — 그사이 다시 열리면 멈춘다
  const exitRef = useRef<Animation | null>(null);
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
      return;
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

  const handleBack = useEffectEvent(() => onOpenChange(false));

  // 방문 기록도 브라우저 쪽 상태라 효과에서 맞춘다(C-18)
  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) queueMicrotask(releaseModalHistory);
      wasOpenRef.current = false;
      return;
    }
    wasOpenRef.current = true;
    // Next 는 pushState 를 가로채 자기 라우터 값을 함께 담는다 — 주소는 그대로라 화면은 안 바뀐다
    if (!isModalHistoryEntry(window.history.state))
      window.history.pushState({ [MODAL_HISTORY_KEY]: true }, '');
    const handlePopState = (event: PopStateEvent) => {
      if (!isModalHistoryEntry(event.state)) handleBack();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [open]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onOpenChange(false);
  };

  // 브라우저가 부모 모르게 닫은 경우(`method="dialog"` 폼 등) — 부모는 아직 open 이라 다시 열 수 없게 되므로 알린다
  const handleClose = () => {
    if (open) onOpenChange(false);
  };

  return { ref, handleCancel, handleClose };
}

/**
 * 창이 열린 채 화면을 옮길 때 — 창이 쌓은 칸을 먼저 걷고(뒤로 가기가 끝난 뒤) `navigate` 를 부른다.
 * 칸을 남긴 채 옮기면 옮긴 화면에서 뒤로 가기를 한 번 더 눌러야 하거나 떠난 화면(지운 저장물 상세)으로 돌아간다.
 * 걷히면서 열린 창은 뒤로 가기로 닫힌다. 맨 위가 우리 칸이 아니면 바로 옮긴다.
 */
export function leaveModalHistory(navigate: () => void) {
  if (!isModalHistoryEntry(window.history.state)) {
    navigate();
    return;
  }
  window.addEventListener('popstate', () => navigate(), { once: true });
  window.history.back();
}

const MODAL_HISTORY_KEY = 'modalDialog';

/** 기록 칸이 창이 쌓은 칸인지 */
function isModalHistoryEntry(state: unknown) {
  return (
    typeof state === 'object' &&
    state !== null &&
    MODAL_HISTORY_KEY in state &&
    state[MODAL_HISTORY_KEY] === true
  );
}

/** 버튼 · Esc 로 닫은 뒤 — 맨 위가 아직 우리 칸이고 칸을 넘겨받을 열린 창이 없으면 걷는다 */
function releaseModalHistory() {
  // 이미 뒤로 가기로 걷혔거나, 열린 채 다른 칸이 위에 쌓였다(화면 이동) — 걷으면 그 이동이 취소된다
  if (!isModalHistoryEntry(window.history.state)) return;
  // 같은 렌더에서 다음 창이 열렸다 — 칸을 그 창에 넘겨준다(닫히는 모션 중인 창은 빼고)
  if (document.querySelector('dialog[open]:not([data-modal-closing])') !== null)
    return;
  window.history.back();
}
