'use client';

/**
 * 이미 저장한 링크 팝업 — 시안 `IMPORT-01 중복된 정보 팝업`, 스펙 I-1 200 `alreadySaved`.
 * 기존 저장물의 플랫폼 · 처음 저장한 날짜와 제목(없으면 링크)을 테두리 상자(시안 "콘텐츠 Slot")에 보여 준다.
 * ⚠️ 임시: 시안의 [보러 가기](기존 저장물 상세로 이동)는 저장물 상세 화면(#73)이 아직 없어 빼고 [닫기]만 둔다 — 상세 경로가 생기면 더한다.
 * 부모가 대상(`item`)이 있을 때만 그린다(C-22).
 */
import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import type { ImportCard } from '@/features/import/api/import-card.schema';
import { formatSavedDate } from '@/features/import/utils';

interface DuplicateDialogProps {
  item: ImportCard;
  onClose: () => void;
}

export function DuplicateDialog({ item, onClose }: DuplicateDialogProps) {
  const meta = [item.platformName, formatSavedDate(item.savedAt)]
    .filter((part) => part !== null)
    .join(' · ');

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title="이미 담아둔 정보예요."
      content={
        <div className="flex flex-col gap-4 rounded-12 border border-gray-150 p-16">
          <p className="typo-caption-1-regular text-gray-400">{meta}</p>
          <p className="truncate typo-label-1-normal-bold text-gray-900">
            {item.title ?? item.originalUrl}
          </p>
        </div>
      }
      actions={
        <Button variant="outlined" size="medium" onClick={onClose}>
          닫기
        </Button>
      }
    />
  );
}
