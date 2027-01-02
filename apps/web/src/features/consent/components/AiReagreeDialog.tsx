'use client';

/**
 * 외부 AI 전송 다시 동의 확인 창 — 철회 안내 줄의 [다시 동의하기]를 누르면 그 화면에서 띄운다 (PRD COMMON-03 12/7 확정).
 * 시안 `COMMON-03 / 다시 동의 확인`(3177:30040): Dialog Tone=Negative · Type=Double · 본문 두 줄 · [취소] Text / [동의하기] Negative(주황 글씨).
 * [동의하기]는 A-4(`AI_TRANSFER`)를 부르고, 끝나면 내 정보 · 동의 상태를 다시 받아(`useAgreeTerms`) 막힌 화면이 풀린 뒤 창이 닫힌다.
 * 저장 실패 문구는 시안에 없어 개인정보 및 데이터 관리 창처럼 본문 아래에 띄운다.
 */
import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { AI_REAGREE_COPY } from '@/features/consent/consent-copy';
import { useAgreeTerms } from '@/features/member/member-queries';

interface AiReagreeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 막은 버튼을 눌러 띄울 때만 바꾼다(`ConsentRequiredDialog`) */
  title?: string;
  /** 다시 동의해 창이 닫힌 뒤 이어서 할 일 */
  onAgreed?: () => void;
}

export function AiReagreeDialog({
  open,
  onOpenChange,
  title = AI_REAGREE_COPY.title,
  onAgreed = () => {},
}: AiReagreeDialogProps) {
  const agree = useAgreeTerms();

  // 창을 닫으면 저장 실패 문구를 지운다
  const handleOpenChange = (next: boolean) => {
    onOpenChange(next);
    if (!next) agree.reset();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      tone="negative"
      variant="double"
      title={title}
      actions={
        <>
          <Button
            variant="text"
            size="medium"
            disabled={agree.isPending}
            onClick={() => handleOpenChange(false)}
          >
            {AI_REAGREE_COPY.cancel}
          </Button>
          <Button
            variant="negative"
            size="medium"
            disabled={agree.isPending}
            onClick={() =>
              agree.mutate(['AI_TRANSFER'], {
                onSuccess: () => {
                  handleOpenChange(false);
                  onAgreed();
                },
              })
            }
          >
            {AI_REAGREE_COPY.confirm}
          </Button>
        </>
      }
    >
      {AI_REAGREE_COPY.description.map((line) => (
        <span key={line} className="block">
          {line}
        </span>
      ))}
      {agree.error !== null && (
        <span role="alert" className="block text-foreground-negative-primary">
          {agree.error.message}
        </span>
      )}
    </Dialog>
  );
}
