/**
 * `ListCell` 한 줄의 안쪽 — 앞 꾸밈 · 글자(+ 보조 설명) · 꺾쇠. 바깥 요소(링크 · 버튼 · 스위치 `<label>`)는 `ListCell` 이 고른다.
 * 꺾쇠는 `gray/200` 이고, 버튼이 꺼져도(`group-disabled`) 같은 색이다.
 */
import type { ReactNode } from 'react';

import { CaretRightIcon } from '@/components/icons/CaretRightIcon';

export interface ListCellSlots {
  /** 글자 앞 꾸밈 — 시안 "앞 아이콘" 자리 */
  leading?: ReactNode;
  /** 글자 아래 줄 — 시안 "보조 설명" 자리 */
  description?: ReactNode;
}

interface ListCellContentProps extends ListCellSlots {
  children: ReactNode;
  hasChevron: boolean;
}

export function ListCellContent({
  leading,
  description,
  children,
  hasChevron,
}: ListCellContentProps) {
  return (
    <>
      {leading}
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span>{children}</span>
        {description}
      </span>
      {hasChevron && (
        <CaretRightIcon className="size-dimension-20 shrink-0 text-gray-200 group-disabled:text-gray-200" />
      )}
    </>
  );
}
