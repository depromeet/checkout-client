'use client';

/** 이번 주 이미지 한도를 다 썼을 때의 안내 창 — 시안 `IMPORT-01 · 저장 한도 안내 창 · 이미지` (PRD 4-1 화면 상태) */
import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';

interface ImageLimitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImageLimitDialog({
  open,
  onOpenChange,
}: ImageLimitDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="이번 주에 담을 수 있는 이미지를 모두 썼어요."
      actions={
        <Button size="medium" onClick={() => onOpenChange(false)}>
          확인
        </Button>
      }
    >
      다음 주 월요일부터 다시 담을 수 있어요.
    </Dialog>
  );
}
