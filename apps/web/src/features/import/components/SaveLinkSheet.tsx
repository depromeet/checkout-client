'use client';

/**
 * 링크로 담기 시트 — 시안 `IMPORT-09 · 링크로 담기 바텀시트 · 기본`(5491:18405).
 * 입력 · 저장 · 이미 저장한 링크 · 오류 · 동의 철회는 가져오기 탭과 같은 `SaveLinkForm` 이 맡고, 문구와 버튼([취소] · [담기])만 시안대로 다르다.
 * 새로 담으면 시트를 닫고 쓰는 쪽에 알린다. 담기 실패는 시트가 모달이라 시트 안 위에 토스트로 알린다.
 * 담는 중에는 닫지 않는다 — 닫은 뒤 결과가 오면 실패 안내와 이미 저장한 링크 팝업이 닫힌 시트 안에 갇혀 보이지 않는다.
 */
import { useEffect, useState } from 'react';

import { useIsMutating } from '@tanstack/react-query';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Toast } from '@/components/toast/Toast';
import { SaveLimitLabel } from '@/features/import/components/SaveLimitLabel';
import { SaveLinkForm } from '@/features/import/components/SaveLinkForm';
import { importMutationKeys } from '@/features/import/import-queries';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

const TITLE = '링크로 담기';

/** 담기 실패 토스트가 떠 있는 시간 — 가져오기 탭 담기 실패와 같다 */
const SAVE_FAILED_TOAST_MS = 3_000;

interface SaveLinkSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 새로 담았을 때 — 시트는 이 컴포넌트가 닫는다 */
  onSaved: () => void;
  /** 동의를 철회한 동안 담으려 할 때 — 안내 창은 쓰는 화면이 시트 위에 띄운다 (COMMON-03) */
  onConsentRequired: () => void;
}

export function SaveLinkSheet({
  open,
  onOpenChange,
  onSaved,
  onConsentRequired,
}: SaveLinkSheetProps) {
  const [saveFailed, setSaveFailed] = useState(false);
  const isSaving = useIsMutating({ mutationKey: importMutationKeys.save }) > 0;
  // 다른 화면에 갔다 돌아오면 떠 있던 담기 실패 토스트는 닫혀 있다(#170)
  useCloseOnHide(() => setSaveFailed(false));

  // 토스트 내리기 타이머라 효과에서 한다(C-18)
  useEffect(() => {
    if (!saveFailed) return;
    const id = setTimeout(() => setSaveFailed(false), SAVE_FAILED_TOAST_MS);
    return () => clearTimeout(id);
  }, [saveFailed]);

  const handleOpenChange = (next: boolean) => {
    if (!next && isSaving) return;
    onOpenChange(next);
  };

  const handleSaved = () => {
    setSaveFailed(false);
    onOpenChange(false);
    onSaved();
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={handleOpenChange}
      handle
      aria-label={TITLE}
      closeOnBackdropClick
    >
      {/* 공용 시트 콘텐츠 자리의 위 8 을 걷어 시안 헤더(높이 56)가 손잡이 바로 아래에 붙게 한다 */}
      <div className="-mt-8 flex h-56 items-center justify-between gap-8">
        <h2 className="typo-heading-2-bold text-gray-850">{TITLE}</h2>
        <SaveLimitLabel variant="count" />
      </div>
      <div className="flex flex-col gap-8 pb-12">
        {saveFailed && (
          <Toast status="negative">
            링크를 저장하지 못했어요. 다시 시도해주세요.
          </Toast>
        )}
        <SaveLinkForm
          memoPlaceholder="메모를 쓰면 분류가 더 정확해져요."
          saveLabel="담기"
          onCancel={() => handleOpenChange(false)}
          buttonGap={40}
          onSaved={handleSaved}
          onSaveFailed={() => setSaveFailed(true)}
          onConsentRequired={onConsentRequired}
          // 가져오기 탭 밖이라 컬렉션에 없는 저장물의 [보러가기]는 가져오기 탭으로 옮긴다
          onViewImportList={null}
        />
      </div>
    </BottomSheet>
  );
}
