'use client';

/**
 * 이미 저장한 링크 팝업 — 시안 `IMPORT-01 중복된 정보 팝업`, 스펙 I-1 200 `alreadySaved`.
 * 기존 저장물의 플랫폼 · 처음 저장한 날짜와 제목(없으면 링크)을 테두리 상자에 보여 준다.
 * ⚠️ 임시: 시안의 [보러 가기](기존 저장물 상세로 이동)는 저장물 상세 화면(#73)이 아직 없어 빼고 [닫기]만 둔다 — 상세 경로가 생기면 더한다.
 * 열림은 부모가 `item` 으로 쥔다 — 있으면 열림(C-22).
 */
import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import type { ImportCard } from '@/features/import/api/import-card.schema';
import { formatSavedDate } from '@/features/import/utils';

interface DuplicateDialogProps {
  item: ImportCard | null;
  onClose: () => void;
}

export function DuplicateDialog({ item, onClose }: DuplicateDialogProps) {
  return (
    <Dialog
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="이미 담아둔 정보예요."
      description={item === null ? null : <SavedItemSummary item={item} />}
      actions={
        <Button variant="outlined" size="medium" onClick={onClose}>
          닫기
        </Button>
      }
    />
  );
}

interface SavedItemSummaryProps {
  item: ImportCard;
}

/** `Dialog` 의 설명은 `<p>` 안이라 줄 나눔은 `span` 으로 한다 */
function SavedItemSummary({ item }: SavedItemSummaryProps) {
  const meta = [item.platformName, formatSavedDate(item.savedAt)]
    .filter((part) => part !== null)
    .join(' · ');

  return (
    <span className="mt-10 flex flex-col gap-4 rounded-12 border border-gray-150 p-16">
      <span className="typo-caption-1-regular text-gray-400">{meta}</span>
      <span className="truncate typo-label-1-normal-bold text-gray-900">
        {item.title ?? item.originalUrl}
      </span>
    </span>
  );
}
