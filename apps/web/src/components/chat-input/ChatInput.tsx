/**
 * 시안 `Chat Input` (1팀 파일 Design System 페이지) 을 따른다 — 전송 버튼이 붙은 채팅 입력창.
 * 시안 속성 Glass → `glass`(C-57). State 는 props 가 아니라 상태로(C-58):
 * - Default — 한 줄 배치(알약 모양), 전송 버튼은 꺼짐. 안내 문구가 한 줄보다 길면(폭 360 기기 등) 끝을 줄임표로 줄인다(#332) —
 *   입력창의 placeholder 는 줄임표가 먹지 않는 웹뷰가 있어, 글자는 투명하게 두고(화면 낭독기용) 같은 자리에 한 줄 문구를 겹쳐 그린다
 * - Filled — 내용(공백 아닌 글자)이 있으면 전송 버튼이 켜진다(시안 `Send Button` Default — `primary/500`)
 * - Multiline — 한 줄을 넘기면 세로 배치(전송 버튼 오른쪽 아래)로 바뀌고 모서리가 `radius/24`.
 *   4줄까지 보이고 그 이상은 입력창 안에서 스크롤한다
 * - Limit — 500자에 닿으면 입력창 위 가운데에 `MiniToast` Light + 경고 아이콘(`Icon/warning-circle`) "500자까지 입력할 수 있어요" 가 뜬다
 * - Disabled — `disabled`. 바탕 `gray/50`, 테두리 · 그림자 · 배경 흐림 없음(Glass 도 같다)
 * 쓸 수는 있되 보내지는 못하게 할 때(예: 채팅 답변 대기 · 저장물 0개, PRD CHAT-05 · CHAT-06)는 `sendDisabled` — 입력창은 기본 모양이고 전송 버튼만 꺼진다.
 * Glass=False 는 흰 바탕 · 흰 60% 테두리 · `Shadow/Normal/Medium`(꺼지면 테두리 · 그림자 없음),
 * Glass=True 는 흰 80% 바탕 · 흰 테두리 · `Glass/Clear`(그림자 + 배경 흐림) — 콘텐츠 위에 떠 있을 때.
 * 값은 쓰는 쪽이 들고(`value` · `onChange`) 보내기는 `onSend` 로 받는다. 시안에 글자 레이블이 없어 `aria-label` · `sendLabel` 이 필수다(C-42 · C-43).
 * 쓰는 토큰: 반경 `radius/full · 24` · `radius/full` · `spacing/16 · 14 · 10 · 8` · `Shadow/Normal/Medium` · `Glass/Clear`,
 * 색 `white` · `gray/900` · `gray/300` · 꺼짐 `gray/50` · `gray/200`, 전송은 `IconButton` Small Solid 에 켜진 바탕 `primary/500`.
 * 꺼진 전송 버튼(시안 `Send Button` Disabled)은 바탕 `gray/100`, 아이콘은 입력창이 켜져 비어 있으면 `gray/500` · 입력창째 막혔으면(동의 철회) `gray/800`.
 */
import { useLayoutEffect, useRef } from 'react';
import type { ComponentProps } from 'react';

import { IconButton } from '@/components/icon-button/IconButton';
import { PaperPlaneRightIcon } from '@/components/icons/PaperPlaneRightIcon';
import { WarningCircleIcon } from '@/components/icons/WarningCircleIcon';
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
  /** 입력은 두고 전송 버튼만 끈다 — 내용이 있어도 켜지지 않는다 */
  sendDisabled?: boolean;
}

export function ChatInput({
  value,
  onSend,
  sendLabel,
  glass = false,
  sendDisabled = false,
  disabled = false,
  placeholder,
  className,
  ...props
}: ChatInputProps) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const canSend = !disabled && !sendDisabled && value.trim() !== '';
  const isAtLimit = value.length >= MAX_LENGTH;
  const isEmpty = value === '';

  // 값이 바뀔 때마다 한 줄 배치에서 재서 여러 줄인지 정하고, 입력창 높이를 4줄까지 늘린다.
  // 배치는 React 상태가 아니라 `data-multiline` 으로 바꿔 한 번의 그리기 안에서 끝낸다.
  // 비어 있으면 늘 한 줄이다 — 재면 안내 문구가 접힌 높이까지 잡혀 빈 칸이 여러 줄 배치가 된다(#332)
  useLayoutEffect(() => {
    const field = fieldRef.current;
    const input = inputRef.current;
    if (field === null || input === null) return;

    field.dataset.multiline = 'false';
    input.style.height = 'auto';
    if (isEmpty) {
      input.style.height = `${LINE_HEIGHT}px`;
      return;
    }
    field.dataset.multiline = String(input.scrollHeight > LINE_HEIGHT);
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, MAX_VISIBLE_HEIGHT)}px`;
  }, [value, isEmpty]);

  return (
    <div className={cn('flex flex-col gap-8', className)}>
      {isAtLimit && (
        <MiniToast
          variant="light"
          icon={WarningCircleIcon}
          className="self-center"
        >
          {LIMIT_MESSAGE}
        </MiniToast>
      )}
      {/* ⚠️ C-56 예외: 글래스 바탕(흰 80%) · 글래스 아닌 테두리(흰 60%)는 시안에 색 토큰이 없어 원색 `white` 에 투명도를 준다 */}
      <div
        ref={fieldRef}
        className={cn(
          'group flex items-center gap-8 rounded-full py-10 pr-10 pl-16',
          'data-[multiline=true]:flex-col data-[multiline=true]:items-stretch data-[multiline=true]:rounded-24 data-[multiline=true]:pt-14',
          // 글래스는 꺼져도 테두리 두께를 남겨(투명) 켜지고 꺼질 때 칸 높이가 흔들리지 않게 한다
          glass &&
            (disabled
              ? 'border border-transparent'
              : 'border border-white shadow-glass-clear backdrop-blur-glass-clear'),
          !glass && !disabled && 'border border-white/60 shadow-normal-medium',
          disabled && 'bg-gray-50',
          !disabled && (glass ? 'bg-white/80' : 'bg-white'),
        )}
      >
        {/* 세로 배치에서 flex-1 이면 높이가 0 에서 시작해 JS 로 준 높이를 잃는다 — 여러 줄일 땐 늘이지 않는다 */}
        <div className="relative flex min-w-0 flex-1 group-data-[multiline=true]:flex-none">
          <textarea
            ref={inputRef}
            rows={1}
            value={value}
            maxLength={MAX_LENGTH}
            disabled={disabled}
            placeholder={placeholder}
            // 빈 칸은 넘침을 숨긴다 — 투명한 안내 문구가 한 줄로 길어져 WebKit 이 가로 스크롤 막대를 그린다(iPhone 375 폭)
            className={cn(
              'scrollbar w-full resize-none bg-transparent typo-body-1-normal-regular text-gray-900 outline-none placeholder:whitespace-nowrap placeholder:text-transparent disabled:text-gray-200',
              isEmpty && 'overflow-hidden',
            )}
            {...props}
          />
          {isEmpty && placeholder !== undefined && (
            <span
              aria-hidden
              className={cn(
                'pointer-events-none absolute inset-0 truncate typo-body-1-normal-regular',
                disabled ? 'text-gray-200' : 'text-gray-300',
              )}
            >
              {placeholder}
            </span>
          )}
        </div>
        <IconButton
          variant="solid"
          size="small"
          icon={PaperPlaneRightIcon}
          aria-label={sendLabel}
          disabled={!canSend}
          // 누르는 순간 포커스가 버튼으로 옮겨 가면 휴대폰 키보드가 닫힌다 — 보낸 뒤에도 이어서 쓰게 입력창에 남긴다
          onMouseDown={(event) => event.preventDefault()}
          onClick={onSend}
          // ⚠️ C-60 예외: 시안 `Send Button` 은 켜짐 `primary/500` · 꺼짐 `gray/100` 바탕이고 아이콘이 입력창 상태로 갈리는데 `IconButton` 에 그 변형이 없어 덮는다. 눌림 색은 시안에 없어 바꾸지 않는다
          className={cn(
            'self-end rounded-full enabled:bg-primary-500 enabled:active:bg-primary-500 disabled:bg-gray-100',
            disabled ? 'disabled:text-gray-800' : 'disabled:text-gray-500',
          )}
        />
      </div>
    </div>
  );
}
