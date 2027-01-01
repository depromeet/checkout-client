/**
 * 시안 `Select List Item` (1팀 파일 Design System 페이지) 을 따른다 — 목록에서 항목을 고르는 줄. 고른 것은 오른쪽 체크로 보인다.
 * 시안 속성은 props 가 아니라 브라우저 · ARIA 상태로(C-57): Selected → `aria-pressed`(체크 `primary/500`, 아니면 `gray/150`),
 * State=Pressed → `active:`. 누르면 바탕(`gray/0`)이 줄 양옆으로 10 씩 넓게 깔린다.
 * 타이틀은 children, 보조문구는 `description` 슬롯(C-59).
 * 쓰는 토큰: 좌우 `spacing/2` · 위아래 `spacing/8` · 사이 `spacing/8` · 글자 줄 사이 `spacing/2` · 반경 `radius/12`.
 */
import type { ComponentProps, ReactNode } from 'react';

import { CheckIcon } from '@/components/icons/CheckIcon';
import { cn } from '@/lib/cn';

export interface SelectListItemProps extends ComponentProps<'button'> {
  /** 시안 "보조문구" */
  description: ReactNode;
}

export function SelectListItem({
  description,
  type = 'button',
  className,
  children,
  ...props
}: SelectListItemProps) {
  return (
    <button
      type={type}
      className={cn(
        'group relative isolate flex w-full items-center gap-8 rounded-12 px-2 py-8 text-left before:absolute before:inset-y-0 before:-right-10 before:-left-10 before:-z-1 before:rounded-12 focus-visible:outline-2 focus-visible:outline-gray-900 active:before:bg-gray-0',
        className,
      )}
      {...props}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="typo-headline-2-bold text-gray-700">{children}</span>
        <span className="typo-label-1-normal-medium text-gray-300">
          {description}
        </span>
      </span>
      <CheckIcon
        bold
        className="size-dimension-24 shrink-0 text-gray-150 group-aria-pressed:text-primary-500"
      />
    </button>
  );
}
