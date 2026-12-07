'use client';

/**
 * ⚠️ 임시 시안 값 — 시안 `Dialog/Resource/Dialog`(Platform=Web) 가 디자인 시스템에 등록되면 맞춘다(결정 기록 0008).
 * 화면 좌우 20 · 휴대폰보다 넓은 화면(sm 이상)에서는 시안 화면 폭 393 안의 대화창 폭(353)을 넘지 않고 가운데 · 모서리 12 ·바탕 `Surface/Elevated/Primary`(= white). 뒤 딤은 `Effect/Dimmer/Primary`(= gray-900 52%) 에 투명도 43.
 * 글 칸: 안쪽 20 · 사이 6 · 제목 `Headline 1/Bold` gray-900 · 설명 `Body 2/Normal - Regular` gray-700 61%.
 * 버튼 칸: 좌우 20 · 아래 12 · 오른쪽 정렬 · 사이 24 — `Button` 을 `actions` 에 넣는다("취소"는 Text · 동작은 Primary 또는 Negative).
 * 본문(설명)은 `children` 으로, 제목 · 버튼은 자리가 정해진 칸이라 슬롯으로 받는다(C-59). 본문은 창 설명(`aria-describedby`)으로 읽힌다. 열림은 부모가 `open` · `onOpenChange` 로 쥔다(C-22).
 */
import { type ReactNode, useId } from 'react';

import { useModalDialog } from '@/components/dialog/useModalDialog';
import { cn } from '@/lib/cn';

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  /** 본문 — 창 설명으로 읽힌다 */
  children: ReactNode;
  actions: ReactNode;
  /** 밖에서 자리를 잡을 때만 (C-60) */
  className?: string;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  actions,
  className,
}: DialogProps) {
  const { ref, handleCancel, handleClose } = useModalDialog(open, onOpenChange);
  const titleId = useId();
  const descriptionId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={handleCancel}
      onClose={handleClose}
      className={cn(
        // 휴대폰(sm 아래)은 폭에 맞춰 늘고, 그보다 넓은 화면에서만 시안 폭으로 묶는다
        // ⚠️ C-56 예외: 최대 폭 353(= 시안 화면 393 − 좌우 20) 은 크기 토큰에 없어 시안 값 그대로 쓴다
        'inset-x-20 mx-auto my-auto w-auto max-w-none rounded-12 bg-white backdrop:bg-gray-900/52 backdrop:opacity-43 sm:max-w-[353px]',
        className,
      )}
    >
      <div className="flex flex-col gap-6 p-20">
        <h2 id={titleId} className="typo-headline-1-bold text-gray-900">
          {title}
        </h2>
        <div
          id={descriptionId}
          className="typo-body-2-normal-regular text-gray-700/61"
        >
          {children}
        </div>
      </div>
      <div className="flex justify-end gap-24 px-20 pb-12">{actions}</div>
    </dialog>
  );
}
