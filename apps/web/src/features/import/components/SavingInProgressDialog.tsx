'use client';

/**
 * 한 번에 담는 중에 또 한 번에 담으려 할 때의 안내 창 — 시안 `IMPORT-08 · 담는 중 안내 창`(5425:15545), PRD 4-1 담기 메뉴.
 * 이미지를 담는 중이면 "링크"를 "이미지"로 쓴다(PRD IMPORT-09)
 */
import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import { BATCH_TYPE_NAME } from '@/features/import/utils';

interface SavingInProgressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 담고 있는 것 */
  type: ImportBatch['type'];
}

export function SavingInProgressDialog({
  open,
  onOpenChange,
  type,
}: SavingInProgressDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`아직 다른 ${BATCH_TYPE_NAME[type]}를 담고 있어요`}
      actions={
        <Button size="medium" onClick={() => onOpenChange(false)}>
          확인
        </Button>
      }
    >
      정리까지 끝나면 다시 가져올 수 있어요.
    </Dialog>
  );
}
