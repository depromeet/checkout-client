/**
 * 시안 `Retry Action`(1팀 파일 Design System 페이지, 세트 2981:21753) — `InlineAlert` 아래 칸의 다시 시도 버튼.
 * 왼쪽에 버튼 이름(`children`), 오른쪽에 남은 횟수(`remaining`, 시안 Remaining — 없으면 그리지 않는다).
 * 시안 상태 속성 State 는 HTML · ARIA 상태로(C-57): disabled → `disabled`, loading → `aria-busy`(누를 수 없게 `disabled` 도 같이 준다).
 * 불러오는 중에는 이름 앞에 돌아가는 표시를 둔다 — 이름 문구(시안 "분류 중")는 쓰는 쪽이 바꿔 넣는다.
 * 쓰는 토큰: 높이 `dimension/48` · 반경 `radius/12` · 좌우 `spacing/16` · 사이 `spacing/4`(돌아가는 표시와 이름 사이는 `spacing/8`) · 바탕 `white` · 테두리 `gray/100`,
 * 이름 `Label 1 Normal/Bold` `gray/900`(비활성 `gray/400`, 불러오는 중 `gray/700`) · 남은 횟수 `Caption 1/Regular` `gray/500`,
 * 돌아가는 표시 14 · 바탕 선 `gray/200` · 움직이는 선 `secondary/500`.
 */
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface RetryActionProps extends ComponentProps<'button'> {
  /** 시안 Remaining — 예: "오늘 4회 남음" */
  remaining?: ReactNode;
}

export function RetryAction({
  remaining,
  type = 'button',
  className,
  children,
  ...props
}: RetryActionProps) {
  const isLoading =
    props['aria-busy'] === true || props['aria-busy'] === 'true';

  return (
    <button
      type={type}
      className={cn(
        'flex h-dimension-48 items-center justify-between gap-4 rounded-12 border border-gray-100 bg-white px-16 text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 disabled:not-aria-busy:text-gray-400 aria-busy:text-gray-700',
        className,
      )}
      {...props}
    >
      <span className="flex items-center gap-8 typo-label-1-normal-bold">
        {isLoading ? (
          <span
            aria-hidden="true"
            className="size-dimension-14 animate-spin rounded-full border-2 border-gray-200 border-t-secondary-500 motion-reduce:animate-none"
          />
        ) : null}
        {children}
      </span>
      {remaining === undefined ? null : (
        <span className="shrink-0 typo-caption-1-regular text-gray-500">
          {remaining}
        </span>
      )}
    </button>
  );
}
