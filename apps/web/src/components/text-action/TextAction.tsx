/**
 * 시안 `Text Action` (1팀 파일 Design System 페이지) 을 따른다.
 * 카드 안의 짧은 동작(다시 정리 같은 재시도)을 밑줄 글자로 보인다 — 링크처럼 보이지만 지금 화면에서 실행하는 동작이라 `<button>` 이다.
 * 시안 속성은 같은 이름의 props 로(C-57): Size → `size`
 * - S: 높이 24 · `Caption 1/Bold`
 * - M: 높이는 글자 줄(22) 그대로 · `Label 1 Reading/Medium`
 * 기본값은 시안 세트의 기본 변형(Size=S) — 그 변형을 쓸 때는 props 를 적지 않는다.
 * State 는 props 가 아니라 브라우저 상태로: Pressed → `active:`, Disabled → `disabled`.
 * 쓰는 토큰: `dimension/24` · `spacing/4`, 색 `gray/400` · 눌림 `gray/500` · 꺼짐 `gray/200`.
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

export type TextActionSize = 'small' | 'medium';

interface TextActionProps extends ComponentProps<'button'> {
  /** 시안 기본 변형 Size=S */
  size?: TextActionSize;
}

const SIZE_CLASS: Record<TextActionSize, string> = {
  small: 'h-dimension-24 typo-caption-1-bold',
  medium: 'typo-label-1-reading-medium',
};

export function TextAction({
  size = 'small',
  type = 'button',
  className,
  ...props
}: TextActionProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center px-4 text-gray-400 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 enabled:active:text-gray-500 disabled:text-gray-200',
        SIZE_CLASS[size],
        className,
      )}
      {...props}
    />
  );
}
