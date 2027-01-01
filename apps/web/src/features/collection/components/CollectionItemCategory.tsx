'use client';

/**
 * 상세 카테고리 줄과 고르기 시트 (PROCESS-02 · INSIGHT-05, spec S-7 · S-8). 시안 5804:27478.
 * 줄의 › 를 누르면 지금 카테고리가 골라진 시트가 열리고, [확인]을 누르면 보낸다. 카테고리가 없으면 기타다.
 * 시트에 X 는 두지 않는다 — 바깥 누르기 · 손잡이 끌기 · Esc · 뒤로 가기로 닫는다 (12/26 확정, 시안 5804:27478).
 * 동의를 철회한 동안은 › 를 숨기고 글자만 보인다 (PRD COMMON-03 12/11, 시안 3177:30605). 모르고 보냈다가 403 이 오면 안내 창을 띄운다.
 * ⚠️ C-17 위반: 고를 카테고리를 경계에 맡기지 않고 여기서 받는다. 경계에 맡기면 한 번 받지 못한 뒤에는 시트를 다시 열어도 다시 받지 않는다.
 * #484 에서 경계를 고치면 되돌린다. 그때 경계는 시트가 열렸을 때만 그린다 — 닫힌 시트도 안을 그려 두어, 늘 그리면 다시 열어도 실패로 남는다
 */
import { useId, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';
import { Radio } from '@/components/radio/Radio';
import {
  collectionQueries,
  useChooseItemCategory,
} from '@/features/collection/collection-queries';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import {
  type DetailToast,
  canEditItem,
  detailCategory,
  isLoadFailure,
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
  const isEditable = canEditItem(item) && !consentWithdrawn;
  // 시트를 열자마자 고를 수 있게 미리 받아 둔다
  const categories = useQuery({
    ...collectionQueries.categories(),
    enabled: isEditable,
  });
  const chooseCategory = useChooseItemCategory(item.itemId);
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { code, name } = detailCategory(item);
  const [selected, setSelected] = useState<CategoryCode>(code);
  // 라디오 묶음 이름은 시트마다 따로 만든다 — 다른 화면에 갔다 와도 앞 상세가 숨어 살아 있어(cacheComponents 의 <Activity>)
  // 이름이 같으면 숨은 앞 상세의 라디오와 한 묶음이 되어 선택 표시를 빼앗긴다(QA)
  const groupName = useId();

  const handleOpen = () => {
    setSelected(code);
    setIsSheetOpen(true);
    if (isLoadFailure(categories)) void categories.refetch();
  };

  const handleError = (error: unknown) => {
    if (error instanceof Error) refetchMeOnConsentBlock(error);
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

  // 누르고 바로 나갔다 와도 실패를 알리도록 `mutate` 콜백 대신 프로미스로 받는다(C-25)
  const handleConfirm = async () => {
    // 지금과 같은 것을 골라도 보낸다 — 서버가 직접 고른 것으로 기억해, 나중에 메모를 써도 자동으로 바꾸지 않는다 (PROCESS-02, spec S-7)
    const choosing = chooseCategory.mutateAsyncOnce(selected);
    if (choosing === undefined) return;
    try {
      await choosing;
      setIsSheetOpen(false);
    } catch (error) {
      setIsSheetOpen(false);
      handleError(error);
    }
  };

  // 정리 전 · 정리 중은 고를 수 없고(서버 409), 동의를 철회한 동안은 시안대로 › 를 숨긴다 — 글자만 보인다
  if (!isEditable)
    return (
      <dl className="box-content flex h-dimension-56 items-center justify-between gap-12 border-b border-gray-100 typo-body-2-reading-bold">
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
        className="box-content flex h-dimension-56 w-full items-center justify-between gap-12 border-b border-gray-100 text-left focus-visible:outline-2 focus-visible:outline-gray-900"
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
              disabled={
                categories.data === undefined || chooseCategory.isPending
              }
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
          {isLoadFailure(categories) && (
            <CollectionLoadError onRetry={() => void categories.refetch()} />
          )}
          {categories.isPending && (
            <div role="status" className="flex justify-center py-48">
              <LoadingIndicator size={24} />
              <span className="sr-only">불러오는 중</span>
            </div>
          )}
          {categories.data !== undefined && (
            // S-8 이 주는 고정 8개를 그 순서대로 (spec S-8)
            <div className="flex flex-col gap-20 py-20">
              {categories.data.categories.map((category) => (
                <Radio
                  key={category.code}
                  name={groupName}
                  value={category.code}
                  checked={selected === category.code}
                  onChange={() => setSelected(category.code)}
                >
                  {category.name}
                </Radio>
              ))}
            </div>
          )}
        </fieldset>
      </BottomSheet>
    </>
  );
}
