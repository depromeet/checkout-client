'use client';

/**
 * 상세 카테고리 줄과 고르기 시트 (PROCESS-02 · INSIGHT-05, spec S-7 · S-8). 시안 5804:27478.
 * 줄의 › 를 누르면 시트가 열리고, 고른 뒤 [확인]을 누르면 보낸다. 미분류로 되돌릴 수는 없어 처음엔 아무것도 골라져 있지 않다.
 * 시트에 X 는 두지 않는다 — 바깥 누르기 · 손잡이 끌기 · Esc · 뒤로 가기로 닫는다 (12/26 확정, 시안 5804:27478).
 * 동의를 철회한 동안은 › 를 숨기고 글자만 보인다 — 시안 "정리 완료 · 동의 철회 후"(3177:30605)대로(12/10 결정).
 *   PRD COMMON-03 "막은 버튼(…카테고리…)은 숨기지 않는다"와 달라 기획에 PRD 수정을 요청한다. 모르고 보냈다가 403 이 오면 안내 창을 띄운다.
 * ⚠️ 임시 문구: 실패 "카테고리를 바꾸지 못했어요." 는 시안 · PRD 에 없어 사용자가 정한 임시 문구다
 */
import { useState } from 'react';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { useChooseItemCategory } from '@/features/collection/collection-queries';
import { CollectionCategoryOptions } from '@/features/collection/components/CollectionCategoryOptions';
import { CollectionQueryBoundary } from '@/features/collection/components/CollectionQueryBoundary';
import {
  type DetailToast,
  canEditItem,
  isMissingItemError,
} from '@/features/collection/utils';
import { useRefetchMeOnConsentBlock } from '@/features/member/member-queries';
import { isConsentRequiredError } from '@/features/member/utils';
import type { CategoryCode } from '@/lib/api/collection-item.schema';
import type { ItemDetail } from '@/lib/api/get-item.schema';

const SHEET_TITLE = '카테고리 변경';
const SHEET_DESCRIPTION = '어떤 관심사에 어울리는 정보인가요?';
const CATEGORY_CHOOSE_FAILED = '카테고리를 바꾸지 못했어요.';

interface CollectionItemCategoryProps {
  item: ItemDetail;
  consentWithdrawn: boolean;
  /** 동의가 없어 막혔을 때 — 상세가 안내 창을 띄운다 */
  onConsentRequired: () => void;
  onNotify: (toast: DetailToast) => void;
}

export function CollectionItemCategory({
  item,
  consentWithdrawn,
  onConsentRequired,
  onNotify,
}: CollectionItemCategoryProps) {
  const chooseCategory = useChooseItemCategory(item.itemId);
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const current = item.category === null ? null : item.category.code;
  const [selected, setSelected] = useState<CategoryCode | null>(current);
  const name = item.category === null ? '미분류' : item.category.name;

  const handleOpen = () => {
    setSelected(current);
    setIsSheetOpen(true);
  };

  const handleError = (error: Error) => {
    refetchMeOnConsentBlock(error);
    if (isConsentRequiredError(error)) {
      onConsentRequired();
      return;
    }
    // 없는 저장물은 상세가 정리하고 돌아간다
    if (isMissingItemError(error)) return;
    onNotify({
      message: CATEGORY_CHOOSE_FAILED,
      status: 'negative',
      undo: null,
    });
  };

  const handleConfirm = () => {
    if (selected === null) return;
    // 지금과 같은 것을 골라도 보낸다 — 서버가 직접 고른 것으로 기억해, 나중에 메모를 써도 자동으로 바꾸지 않는다 (PROCESS-02, spec S-7)
    chooseCategory.mutate(selected, {
      onSuccess: () => setIsSheetOpen(false),
      onError: (error) => {
        setIsSheetOpen(false);
        handleError(error);
      },
    });
  };

  // 정리 전 · 정리 중은 고를 수 없고(서버 409), 동의를 철회한 동안은 시안대로 › 를 숨긴다 — 글자만 보인다
  if (!canEditItem(item) || consentWithdrawn)
    return (
      <dl className="flex h-dimension-56 items-center justify-between gap-12 border-b border-gray-100 typo-body-2-reading-bold">
        <dt className="shrink-0 text-gray-900">카테고리</dt>
        <dd className="truncate typo-body-2-reading-regular text-gray-500">
          {name}
        </dd>
      </dl>
    );

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={handleOpen}
        className="flex h-dimension-56 w-full items-center justify-between gap-12 border-b border-gray-100 text-left focus-visible:outline-2 focus-visible:outline-gray-900"
      >
        <span className="shrink-0 typo-body-2-reading-bold text-gray-900">
          카테고리
        </span>
        <span className="flex min-w-0 items-center gap-8 typo-body-2-reading-regular text-gray-500">
          <span className="truncate">{name}</span>
          <CaretRightIcon className="size-dimension-20 shrink-0" />
        </span>
      </button>
      <BottomSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        aria-label={SHEET_TITLE}
        handle
        closeOnBackdropClick
        footer={
          <Cta safeArea={false} className="pb-8">
            <Button
              variant="primary"
              size="large"
              disabled={selected === null || chooseCategory.isPending}
              onClick={handleConfirm}
            >
              확인
            </Button>
          </Cta>
        }
      >
        {/* 공용 시트 콘텐츠 자리의 위 8 을 걷어 시안 헤더(높이 56)가 손잡이 바로 아래에 붙게 한다 */}
        <h2 className="-mt-8 flex h-56 items-center typo-heading-2-bold text-gray-850">
          {SHEET_TITLE}
        </h2>
        <fieldset>
          <legend className="typo-label-1-normal-regular text-gray-500">
            {SHEET_DESCRIPTION}
          </legend>
          <CollectionQueryBoundary>
            <CollectionCategoryOptions
              value={selected}
              onValueChange={setSelected}
            />
          </CollectionQueryBoundary>
        </fieldset>
      </BottomSheet>
    </>
  );
}
