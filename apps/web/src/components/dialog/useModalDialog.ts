'use client';

import { type SyntheticEvent, useEffect, useRef } from 'react';

/**
 * 네이티브 `<dialog>` 를 부모의 `open` 에 맞춰 모달로 열고 닫는다(`Dialog` · `BottomSheet` 공용).
 * 모달로 열면 브라우저가 바깥을 못 누르게 막고 포커스를 안에 가두며, Esc 는 `cancel` 로 와서 `onOpenChange(false)` 를 부른다 —
 * 실제로 닫는 일은 부모가 `open` 을 내릴 때 한다(C-22). 브라우저가 직접 닫으면 `close` 로 와서 부모에게 같이 알린다.
 */
export function useModalDialog(
  open: boolean,
  onOpenChange: (open: boolean) => void,
) {
  const ref = useRef<HTMLDialogElement>(null);

  // 브라우저 dialog API 와 맞추는 일이라 효과에서 한다(C-18)
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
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
