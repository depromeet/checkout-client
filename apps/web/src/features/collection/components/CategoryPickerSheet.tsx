'use client';

/**
 * 카테고리 선택 시트 (INSIGHT-04, 시안 5804:29232). 하나를 누르면 시트가 닫히고 목록이 바로 바뀐다.
 * 시안에 닫기 버튼이 없다 — 바깥 누르기 · 손잡이 끌기 · Esc · 뒤로 가기로 닫는다.
 */
import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { CheckIcon } from '@/components/icons/CheckIcon';
import { pickableCategories } from '@/features/collection/utils';
import type { SummaryCategory } from '@/lib/api/get-item-summary.schema';

interface CategoryPickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** S-1 이 준 그대로 — 0개인 카테고리도 들어 있다 */
  categories: SummaryCategory[];
  /** 지금 보는 카테고리의 `code`. 전체면 null */
  value: string | null;
  onValueChange: (value: string | null) => void;
}

const TITLE = '카테고리 선택';

export function CategoryPickerSheet({
  open,
  onOpenChange,
  categories,
  value,
  onValueChange,
}: CategoryPickerSheetProps) {
  const options = [
    { code: null, name: '전체' },
    ...pickableCategories(categories, value),
  ];

  // 고른 카테고리는 주소에 담긴다 — 시트가 쥔 기록 칸을 걷은 뒤에 바꿔야 걷히면서 옛 주소로 돌아가지 않는다. 걷히면 시트도 닫힌다
  const handlePick = (code: string | null) => {
    if (code === value) onOpenChange(false);
    else leaveModalHistory(() => onValueChange(code));
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      handle
      aria-label={TITLE}
      closeOnBackdropClick
    >
      {/* 공용 시트 콘텐츠 자리의 위 8 을 걷어 시안 헤더(높이 56)가 손잡이 바로 아래에 붙게 한다 */}
      <h2 className="-mt-8 flex h-56 items-center typo-heading-2-bold text-gray-850">
        {TITLE}
      </h2>
      {/* 누르면 시안대로 배경이 글자 양옆으로 넓게 깔린다 — 시트 여백(20) 안으로 10 씩 (시안 Select List Item State=Pressed) */}
      <ul className="-mx-10 pb-12">
        {options.map(({ code, name }) => (
          <li key={code ?? 'ALL'}>
            {/* ⚠️ C-56 예외: 시안 Select List Item 높이 54px */}
            <button
              type="button"
              aria-current={code === value ? 'true' : undefined}
              onClick={() => handlePick(code)}
              className="flex h-[54px] w-full items-center justify-between gap-8 rounded-12 px-12 text-left typo-headline-2-bold text-gray-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-900 active:bg-gray-0"
            >
              <span className="min-w-0 truncate">{name}</span>
              {code === value && (
                <CheckIcon
                  bold
                  className="size-dimension-24 shrink-0 text-primary-500"
                />
              )}
            </button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
