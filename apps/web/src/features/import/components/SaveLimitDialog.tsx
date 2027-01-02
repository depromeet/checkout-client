'use client';

/** 이번 주 한도를 다 썼을 때의 안내 창 — 시안 `IMPORT-01 · 저장 한도 안내 창 · 링크`(5200:13952) · `· 이미지` (PRD 4-1 화면 상태) */
import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';

const TITLE = {
  link: '이번 주에 담을 수 있는 링크를 모두 썼어요.',
  image: '이번 주에 담을 수 있는 이미지를 모두 썼어요.',
} as const;

interface SaveLimitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 어느 한도를 다 썼는지 */
  target: 'link' | 'image';
}

export function SaveLimitDialog({
  open,
  onOpenChange,
  target,
}: SaveLimitDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={TITLE[target]}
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
