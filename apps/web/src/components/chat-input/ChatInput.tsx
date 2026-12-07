/**
 * 시안 `Chat Input` (Depromeet19 Design System · 🧩 Components, 2026-12-07 16:13) 을 따른다 — 전송 버튼이 붙은 채팅 입력창.
 * 시안 속성 Glass → `glass`(C-57). State 는 props 가 아니라 상태로(C-58):
 * - Default — 한 줄 배치(알약 모양), 전송 버튼은 꺼짐
 * - Filled — 내용(공백 아닌 글자)이 있으면 전송 버튼이 켜진다(`color/action`)
 * - Multiline — 한 줄을 넘기면 세로 배치(전송 버튼 오른쪽 아래)로 바뀌고 모서리가 `chat-input/radius-multiline`.
 *   4줄까지 보이고 그 이상은 입력창 안에서 스크롤한다
 * - Limit — 500자에 닿으면 입력창 위에 `MiniToast` Info "500자까지 입력할 수 있어요" 가 뜬다
 * - Disabled — `disabled`. 바탕 `color/disabled-bg`(Glass 면 80%)
 * Glass=False 는 흰 바탕 · 흰 60% 테두리 · `Shadow/Normal/Medium`(꺼지면 테두리 · 그림자 없음),
 * Glass=True 는 흰 60% 바탕 · 흰 80% 테두리 · `Glass/Clear`(그림자 + 배경 흐림) — 콘텐츠 위에 떠 있을 때.
 * 값은 쓰는 쪽이 들고(`value` · `onChange`) 보내기는 `onSend` 로 받는다. 시안에 글자 레이블이 없어 `aria-label` · `sendLabel` 이 필수다(C-42 · C-43).
 * 쓰는 토큰: `chat-input/radius(-multiline)` · `chat-input/send-radius` · `spacing/16 · 14 · 10 · 8` · `Shadow/Normal/Medium` · `Glass/Clear`,
 * 색 `color/bg` · `color/text-strong` · `color/text-assistive` · 꺼짐 `color/disabled-bg` · `color/disabled-fg`, 전송은 `IconButton` Small Solid.
 */
import { useLayoutEffect, useRef } from 'react';
import type { ComponentProps } from 'react';

import { IconButton } from '@/components/icon-button/IconButton';
import { PaperPlaneRightIcon } from '@/components/icons/PaperPlaneRightIcon';
import { MiniToast } from '@/components/mini-toast/MiniToast';
import { cn } from '@/lib/cn';

/** 시안 설명 "최대 500자" */
const MAX_LENGTH = 500;
const LIMIT_MESSAGE = '500자까지 입력할 수 있어요';
/** 글자 `Body 1 Normal` 의 줄 높이 — 이보다 높으면 여러 줄이다 */
const LINE_HEIGHT = 24;
/** 시안 "최대 4줄까지 보이고" — 줄 높이 24 × 4 */
const MAX_VISIBLE_HEIGHT = LINE_HEIGHT * 4;

interface ChatInputProps extends Omit<
  ComponentProps<'textarea'>,
  'value' | 'maxLength' | 'rows' | 'aria-label'
> {
  value: string;
  onSend: () => void;
  /** 입력창 이름 (C-43) */
  'aria-label': string;
  /** 전송 버튼 이름 — 아이콘만 있어 화면 낭독기가 읽는다 (C-42) */
  sendLabel: string;
  /** 시안 Glass — 콘텐츠 위에 떠 있을 때 반투명 글래스 */
  glass?: boolean;
}

export function ChatInput({
  value,
  onSend,
  sendLabel,
  glass = false,
  disabled = false,
  className,
  ...props
}: ChatInputProps) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const canSend = !disabled && value.trim() !== '';
  const isAtLimit = value.length >= MAX_LENGTH;

  // 값이 바뀔 때마다 한 줄 배치에서 재서 여러 줄인지 정하고, 입력창 높이를 4줄까지 늘린다.
  // 배치는 React 상태가 아니라 `data-multiline` 으로 바꿔 한 번의 그리기 안에서 끝낸다
  useLayoutEffect(() => {
    const field = fieldRef.current;
    const input = inputRef.current;
    if (field === null || input === null) return;

    field.dataset.multiline = 'false';
    input.style.height = 'auto';
    field.dataset.multiline = String(input.scrollHeight > LINE_HEIGHT);
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, MAX_VISIBLE_HEIGHT)}px`;
  }, [value]);

  return (
    <div className={cn('flex flex-col gap-8', className)}>
      {isAtLimit && (
        <MiniToast variant="info" className="self-center">
          {LIMIT_MESSAGE}
        </MiniToast>
      )}
      {/* ⚠️ C-56 예외: 글래스 바탕(흰 60%) · 테두리(흰 60% · 80%)는 시안에 색 토큰이 없어 원색 `white` 에 투명도를 준다 */}
      <div
        ref={fieldRef}
        className={cn(
          'group flex items-center gap-8 rounded-chat-input-radius py-10 pr-10 pl-16',
          'data-[multiline=true]:flex-col data-[multiline=true]:items-stretch data-[multiline=true]:rounded-chat-input-radius-multiline data-[multiline=true]:pt-14',
          glass
            ? 'border border-white/80 shadow-glass-clear backdrop-blur-glass-clear'
            : !disabled && 'border border-white/60 shadow-normal-medium',
          glass && (disabled ? 'bg-disabled-bg/80' : 'bg-white/60'),
          !glass && (disabled ? 'bg-disabled-bg' : 'bg-bg'),
        )}
      >
        <textarea
          ref={inputRef}
          rows={1}
          value={value}
          maxLength={MAX_LENGTH}
          disabled={disabled}
          // 세로 배치에서 flex-1 이면 높이가 0 에서 시작해 JS 로 준 높이를 잃는다 — 여러 줄일 땐 늘이지 않는다
          className="scrollbar min-w-0 flex-1 resize-none bg-transparent typo-body-1-normal-regular text-text-strong outline-none group-data-[multiline=true]:flex-none placeholder:text-text-assistive disabled:text-disabled-fg disabled:placeholder:text-disabled-fg"
          {...props}
        />
        <IconButton
          variant="solid"
          size="small"
          icon={PaperPlaneRightIcon}
          aria-label={sendLabel}
          disabled={!canSend}
          onClick={onSend}
          className="self-end rounded-chat-input-send-radius"
        />
      </div>
    </div>
  );
}
