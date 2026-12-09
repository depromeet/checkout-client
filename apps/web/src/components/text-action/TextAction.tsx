/**
 * 시안 `Text Action` (1팀 파일 Design System 페이지) 을 따른다.
 * 카드 안의 짧은 동작(다시 정리 같은 재시도)을 밑줄 글자로 보인다 — 링크처럼 보이지만 지금 화면에서 실행하는 동작이라 `<button>` 이다.
 * 시안 속성은 같은 이름의 props 로(C-57): Size → `size`(XS 28 · S 32 · M 40, 글자는 셋 다 Caption 1/Bold).
 * 기본값은 시안 세트의 기본 변형(Size=XS) — 그 변형을 쓸 때는 props 를 적지 않는다.
 * State 는 props 가 아니라 브라우저 상태로: Pressed → `active:`, Disabled → `disabled`.
 * 쓰는 토큰: `dimension/28 · 32 · 40` · `spacing/4 · 8`, 색 `gray/900` · 눌림 `primary/600` · 꺼짐 `gray/300`.
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

export type TextActionSize = 'xsmall' | 'small' | 'medium';

interface TextActionProps extends ComponentProps<'button'> {
  /** 시안 기본 변형 Size=XS */
  size?: TextActionSize;
}

const SIZE_CLASS: Record<TextActionSize, string> = {
  xsmall: 'h-dimension-28 px-4',
  small: 'h-dimension-32 px-4',
  medium: 'h-dimension-40 px-4',
};

export function TextAction({
  size = 'xsmall',
  type = 'button',
  className,
  ...props
}: TextActionProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center typo-caption-1-bold text-gray-400 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 enabled:active:text-gray-500 disabled:text-gray-200',
        SIZE_CLASS[size],
        className,
      )}
      {...props}
    />
  );
}
