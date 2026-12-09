'use client';

/**
 * 동의를 철회한 동안 막은 버튼(채팅 [다시 시도하기])을 누르면 띄우는 안내 창 (PRD COMMON-03).
 * 시안 프레임이 없어 문구는 PRD 그대로 두고, 모양은 같은 흐름의 다시 동의 확인 창(3177:30040)을 따른다 —
 * Dialog Tone=Negative · Type=Double · 제목만 · [취소] Text / [다시 동의하기] Negative(주황 글씨).
 */
import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { CHAT_COPY } from '@/features/chat/chat-copy';

interface ConsentRequiredDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** [다시 동의하기] — 이 창을 닫고 다시 동의 확인 창을 띄운다 */
  onReagree: () => void;
}

export function ConsentRequiredDialog({
  open,
  onOpenChange,
  onReagree,
}: ConsentRequiredDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      tone="negative"
      variant="double"
      title={CHAT_COPY.consentRequiredTitle}
      actions={
        <>
          <Button
            variant="text"
            size="medium"
            onClick={() => onOpenChange(false)}
          >
            {CHAT_COPY.cancel}
          </Button>
          <Button variant="negative" size="medium" onClick={onReagree}>
            {CHAT_COPY.reagree}
          </Button>
        </>
      }
    />
  );
}
