'use client';

/**
 * 확인이 필요한 까닭 — 묶음 제목 옆 안내 아이콘을 누르면 뜬다 (PRD 4-1, 시안 5417:11755 · 5511:13009).
 * 시안에 닫기 버튼이 없다 — [확인] · 바깥 누르기 · 손잡이 끌기 · Esc · 뒤로 가기로 닫는다.
 * ⚠️ 시안의 "정리하지 못했어요" 문구가 PRD 와 다르다("왜 정리하지 못했나요?"). 노트가 PRD 4-1 을 가리켜 PRD 문구를 쓴다
 */
import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';
import { ATTENTION_REASON } from '@/features/collection/utils';
import type { AttentionGroup } from '@/lib/api/get-attention-items.schema';

interface AttentionReasonSheetProps {
  group: AttentionGroup;
  open: boolean;
  onClose: () => void;
}

export function AttentionReasonSheet({
  group,
  open,
  onClose,
}: AttentionReasonSheetProps) {
  const { title, description } = ATTENTION_REASON[group];

  return (
    <BottomSheet
      open={open}
      onOpenChange={onClose}
      handle
      aria-label={title}
      closeOnBackdropClick
      footer={
        <div className="p-20">
          <Button className="w-full" onClick={onClose}>
            확인
          </Button>
        </div>
      }
    >
      {/* 공용 시트 콘텐츠 자리의 위 8 을 걷어 시안 헤더(높이 56)가 손잡이 바로 아래에 붙게 한다 */}
      <h2 className="-mt-8 flex h-56 items-center typo-heading-2-bold text-gray-850">
        {title}
      </h2>
      {/* 아래 여백 20 가운데 8 은 공용 시트 콘텐츠 자리가 준다 */}
      <p className="pb-12 typo-body-1-reading-regular text-gray-600">
        {description}
      </p>
    </BottomSheet>
  );
}
