/**
 * 시안 `Chat FAB` (1팀 파일 Design System 2981:21799) 를 따른다 — 채팅 화면 위에 떠 있는 둥근 유리 버튼.
 * 시안 세트는 변형이 Default 하나라 props 로 고를 변형이 없다(C-57). 시안 기본 아이콘은 `dots-three` 고,
 * 채팅 화면은 같은 버튼에 아이콘만 바꿔 쓴다(⋯ 메뉴 · 맨 아래로) — 그래서 아이콘은 `icon` 으로 받는다(C-59).
 * 글자가 없어 `aria-label` 이 필수다(C-42). State 는 props 가 아니라 브라우저 상태로: 눌림 `active:`, 꺼짐 `disabled`.
 * 모양: 48 · 모서리 끝까지 · 흰 80% 바탕 · 흰 테두리 1 · `Glass/Clear`(그림자 + 배경 흐림) · 아이콘 24 gray-900.
 * ⚠️ C-56 예외: 흰 80% 바탕은 시안에 색 토큰이 없어 원색 `white` 에 투명도를 준다(공용 ChatInput 글래스와 같은 방식). 눌림 · 꺼짐 모양은 시안에 없어 IconButton 을 따른다.
 */
import type { ComponentProps, ComponentType } from 'react';

import type { IconProps } from '@/components/icons/SvgIcon';
import { cn } from '@/lib/cn';

export interface ChatFabProps extends Omit<
  ComponentProps<'button'>,
  'children' | 'aria-label'
> {
  icon: ComponentType<IconProps>;
  /** 아이콘만 보여서 화면 낭독기가 읽을 이름 (C-42) */
  'aria-label': string;
}

export function ChatFab({
  icon: Icon,
  type = 'button',
  className,
  ...props
}: ChatFabProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex size-dimension-48 shrink-0 items-center justify-center rounded-full border border-white bg-white/80 text-gray-900 shadow-glass-clear backdrop-blur-glass-clear focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 enabled:active:bg-gray-50 disabled:text-gray-200',
        className,
      )}
      {...props}
    >
      <Icon className="size-dimension-24" />
    </button>
  );
}
