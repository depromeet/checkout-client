/**
 * 동의를 철회한 동안 막은 버튼(저장 · 메모 · [다시 정리하기] · 채팅 [다시 시도하기])을 누르면 띄우는 동의 창 (PRD COMMON-03 12/19 확정).
 * 시안 `COMMON-03 · 다시 동의 확인 창 · 막힌 기능에서`(4541:7894) — 제목만 다르고 나머지는 다시 동의 확인 창과 같다.
 * [동의하기]는 다른 창을 거치지 않고 바로 다시 동의한다.
 */
import { AiReagreeDialog } from '@/features/consent/components/AiReagreeDialog';
import { CONSENT_REQUIRED_TITLE } from '@/features/consent/consent-copy';

interface ConsentRequiredDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 다시 동의한 뒤 막혔던 일을 이어서 할 때 */
  onAgreed?: () => void;
}

export function ConsentRequiredDialog({
  open,
  onOpenChange,
  onAgreed,
}: ConsentRequiredDialogProps) {
  return (
    <AiReagreeDialog
      open={open}
      onOpenChange={onOpenChange}
      title={CONSENT_REQUIRED_TITLE}
      onAgreed={onAgreed}
    />
  );
}
