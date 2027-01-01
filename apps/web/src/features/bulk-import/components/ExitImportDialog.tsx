'use client';

/** 링크를 찾거나 고르는 중에 나가려 할 때의 확인 창 (시안 5425:15914 · 5469:4989) */
import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';

interface ExitImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 고르는 중인지 — 아니면 찾는 중이다 */
  isPicking: boolean;
  onExit: () => void;
}

export function ExitImportDialog({
  open,
  onOpenChange,
  isPicking,
  onExit,
}: ExitImportDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      variant="double"
      title={
        isPicking ? '링크 고르기를 그만할까요?' : '링크 찾기를 그만할까요?'
      }
      actions={
        <>
          <Button
            variant="secondary"
            size="medium"
            onClick={() => onOpenChange(false)}
          >
            취소
          </Button>
          <Button size="medium" onClick={onExit}>
            나가기
          </Button>
        </>
      }
    >
      나가면 파일을 다시 읽어야 해요.
    </Dialog>
  );
}
