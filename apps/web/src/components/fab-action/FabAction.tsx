/**
 * 시안 `FAB Action`(4807:27082)을 따른다 — 플로팅 버튼을 누르면 그 위에 쌓이는 알약 모양 버튼.
 * 시안 변형은 Default 하나라 고를 변형이 없다(C-57). 시안의 App Stack on-off 는 글자 앞 꾸밈 `leading` 으로(C-59).
 * 눌림 모양은 시안에 없어 공용 `Fab` 처럼 `gray/50` 으로 한다. 딤 위에 놓여 포커스 테두리는 흰색이다(C-43).
 * 쓰는 토큰: 높이 `dimension/48` · 좌우 `spacing/20` · 사이 `spacing/6` · 바탕 `white` · 글자 `gray/700` + `Body 1 Normal/Medium` · 그림자 `Glass/Clear`.
 * 시안 모서리 36 은 높이 48 에서 끝까지 둥근 모양이라 `radius/full` 로 둔다.
 */
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface FabActionProps extends ComponentProps<'button'> {
  /** 시안 App Stack 자리 */
  leading?: ReactNode;
}

export function FabAction({
  leading,
  type = 'button',
  className,
  children,
  ...props
}: FabActionProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex h-dimension-48 shrink-0 items-center justify-center gap-6 rounded-full bg-white px-20 typo-body-1-normal-medium text-gray-700 shadow-glass-clear focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white enabled:active:bg-gray-50',
        className,
      )}
      {...props}
    >
      {leading}
      {children}
    </button>
  );
}
