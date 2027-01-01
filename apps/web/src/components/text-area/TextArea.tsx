/**
 * 시안 `Text Area` (1팀 파일 Design System 페이지) 를 따른다 — 여러 줄 입력 칸.
 * 시안 속성(State=Normal · Negative × Active × Focus × Disabled)은 props 가 아니라 브라우저 · ARIA 상태로(C-58):
 * Focus → `focus-within:`, Active → 입력한 값, State=Negative → `aria-invalid`, Disabled → `disabled`.
 * Negative 는 오류가 풀릴 때까지 테두리(`primary/400` 1)와 도움말이 빨갛다 — 포커스와 상관없다.
 * 누르면 안내를 띄워야 해 막을 수 없는 칸은 `aria-disabled` 로 Disabled 모양만 준다 — 입력은 쓰는 쪽이 `readOnly` 로 막는다(`looksDisabled`).
 * Disabled 는 바탕 `gray/0` · 테두리 `gray/100`, 글자는 빈 칸 안내 `gray/200` · 입력한 값 `gray/400` 이고 글자 수는 `gray/300` 그대로다.
 * 레이블 · 도움말은 `label` · `helper`, 레이블이 없으면 `aria-label` 필수(C-43).
 * 글자 수 카운터(시안 "on-off")는 `showCounter` + `maxLength` 로 켜고, 칸 아래 줄 왼쪽에 "입력한 수/최대" 로 보인다.
 * 최대 수가 되면 더 입력되지 않는다 — `maxLength` 를 `<textarea>` 에도 넘긴다(디자인 답: 초과 입력은 막고, 초과 상태 색은 없다).
 * 세는 법이 입력 그대로의 길이와 다르면(서버가 앞뒤 공백을 빼고 세는 메모 등) 쓰는 쪽이 `count` 로 보일 수를 넘긴다.
 * 최대 수에 닿았다는 안내는 시안 Error 처럼 쓰는 쪽이 `aria-invalid` · `helper` 로 보인다 — 시안 Error 의 카운터는 회색 그대로다.
 * 전송 버튼(시안 "on-off", AI 채팅 입력창용)은 그려진 변형이 없어 아래 줄 오른쪽 자리 이름 슬롯 `send`(시안 레이어 `Bottom > Send`)로 받는다(C-59) —
 * "내용이 있을 때만 활성"은 버튼을 넣는 쪽이 `disabled` 로 정한다. 채팅 입력은 `ChatInput` 이 따로 있다.
 * 칸 높이는 정해 두지 않고 내용을 따라 늘어난다(시안 Field Hug) — 빈 칸은 한 줄. 고정 높이면 긴 내용의 앞부분이 위로 밀려 안 보여서,
 * 입력한 내용이 전부 보이게 바꿨다. 최대 높이는 두지 않는다 — 메모가 최대 200자라 디자인에서 잡지 않았다.
 * `resting="muted"` 는 쓸 수 있는데 포커스가 없을 때 Disabled 바탕(`gray/0`)으로 둔다 — 시안 상세의 빈 메모 칸이 이 모양이고, 포커스되면 Focused(흰 바탕)다.
 * 쓰는 토큰: 칸 `spacing/16` · `spacing/12` · `radius/12` · `field/border` · `spacing/8` · 아래 줄 간격 `spacing/12`,
 * 색 `white` · 테두리 `gray/100` · 초점 `gray/200` · 오류 `primary/400` · `primary/500` · 글자 `gray/900` · `gray/700` · `gray/500` · `gray/300`.
 */
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, ComponentProps, ReactNode } from 'react';

import { isInvalid, looksDisabled } from '@/components/text-field/utils';
import { cn } from '@/lib/cn';

type TextAreaProps = Omit<
  ComponentProps<'textarea'>,
  'aria-label' | 'maxLength'
> & {
  /** 도움말 — `aria-invalid` 이면 오류 메시지로 빨갛게 보인다 */
  helper?: ReactNode;
  /** 아래 줄 오른쪽 — 시안 "전송 버튼 on-off" 자리(레이어 `Send`) */
  send?: ReactNode;
  /** 포커스가 없을 때 바탕 — `muted` 는 Disabled 바탕(`gray/0`), 포커스되면 흰 바탕 */
  resting?: 'default' | 'muted';
} & (
    | {
        showCounter: true;
        maxLength: number;
        /** 카운터에 보일 수 — 없으면 입력 그대로의 길이 */
        count?: number;
      }
    | { showCounter?: false; maxLength?: never; count?: never }
  ) &
  (
    | { label: ReactNode; 'aria-label'?: never }
    | {
        label?: never;
        /** 보이는 레이블이 없을 때 화면 낭독기가 읽을 이름 (C-43) */
        'aria-label': string;
      }
  );

export function TextArea({
  label,
  helper,
  send,
  resting = 'default',
  showCounter = false,
  maxLength,
  count,
  id,
  value,
  defaultValue,
  onChange,
  disabled = false,
  className,
  ref,
  ...props
}: TextAreaProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const hasError = isInvalid(props['aria-invalid']);
  const dimmed = looksDisabled(disabled, props['aria-disabled']);
  // 값을 쓰는 쪽이 들고 있으면(value) 그 길이를, 아니면 입력할 때마다 센 길이를 쓴다
  const [typedLength, setTypedLength] = useState(
    String(defaultValue ?? '').length,
  );
  const typed = value === undefined ? typedLength : String(value).length;
  const length = count ?? typed;
  const hasBottom = showCounter || send !== undefined;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 높이를 재는 안쪽 ref 와 쓰는 쪽이 넘긴 ref(C-58)에 같은 요소를 건다 — 쓰는 쪽 ref 가 있어도 자동 높이가 꺼지지 않게
  const setTextareaRef = (node: HTMLTextAreaElement | null) => {
    textareaRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref !== undefined && ref !== null) ref.current = node;
  };

  // 내용 높이에 맞춘다 — 줄여 둔 뒤 재야 지운 만큼 줄어든다.
  // 숨긴 칸(`hidden` 안 — 회원 입구가 내 정보를 받기 전 등)은 잰 값이 0 이라, 그때는 높이를 비워 `rows` 한 줄로 둔다 —
  // 0 을 적으면 보이게 된 뒤에도 값이 바뀔 때까지 칸이 사라진다(#140)
  const fitHeight = () => {
    const textarea = textareaRef.current;
    if (textarea === null) return;
    textarea.style.height = 'auto';
    const { scrollHeight } = textarea;
    textarea.style.height = scrollHeight === 0 ? '' : `${scrollHeight}px`;
  };

  // 쓰는 쪽이 값을 바꿔도(비우기 등) 높이를 다시 맞춘다
  useLayoutEffect(fitHeight, [value]);

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const textarea = event.target;
    const heightBefore = Number.parseFloat(textarea.style.height) || 0;
    setTypedLength(textarea.value.length);
    fitHeight();
    // 줄이 늘면 아래 줄(글자 수 · 버튼)까지 보이게 맞춘다 — 브라우저는 글자가 있는 줄만 보이게 해, 키보드가 열려 있으면 아래 줄이 그 밑으로 들어간다
    const field = textarea.closest('[data-field]');
    if (
      field !== null &&
      Number.parseFloat(textarea.style.height) > heightBefore
    )
      field.scrollIntoView({ block: 'nearest' });
    if (onChange !== undefined) onChange(event);
  };

  return (
    // 키보드가 열리면 글 칸만이 아니라 이 칸 전체(이름 · 테두리 칸 · 안내)가 보이게 맞춘다(KeyboardViewport · #220)
    <div data-field className={cn('flex flex-col gap-8', className)}>
      {label !== undefined && (
        <label
          htmlFor={inputId}
          className={cn(
            'typo-label-1-normal-medium',
            dimmed ? 'text-gray-200' : 'text-gray-700',
          )}
        >
          {label}
        </label>
      )}
      <div
        className={cn(
          'flex flex-col gap-8 rounded-12 px-16 py-12',
          dimmed
            ? 'bg-gray-0'
            : resting === 'muted'
              ? 'bg-gray-0 focus-within:bg-white'
              : 'bg-white',
          'border-width-field-border',
          hasError && !dimmed ? 'border-primary-400' : 'border-gray-100',
          !hasError && !dimmed && 'focus-within:border-gray-200',
        )}
      >
        <textarea
          ref={setTextareaRef}
          rows={1}
          maxLength={maxLength}
          id={inputId}
          value={value}
          defaultValue={defaultValue}
          disabled={disabled}
          onChange={handleChange}
          aria-describedby={helper === undefined ? undefined : helperId}
          className="resize-none overflow-hidden bg-transparent typo-body-1-normal-regular text-gray-900 outline-none placeholder:text-gray-300 disabled:text-gray-400 disabled:placeholder:text-gray-200 aria-disabled:text-gray-400 aria-disabled:placeholder:text-gray-200"
          {...props}
        />
        {hasBottom && (
          // ⚠️ C-56 예외: 아래 줄 높이 22 는 토큰이 없다(시안 `Bottom` 301×22 — 버튼 글자 Body 2 의 줄 높이)
          <div className="flex min-h-[22px] items-center gap-12">
            {showCounter && (
              <p className="min-w-0 flex-1 typo-caption-1-regular text-gray-300">
                {length}/{maxLength}
              </p>
            )}
            {send !== undefined && (
              <div className="ml-auto flex shrink-0">{send}</div>
            )}
          </div>
        )}
      </div>
      {helper !== undefined && (
        <p
          id={helperId}
          className={cn(
            'typo-caption-1-regular',
            dimmed && 'text-gray-200',
            !dimmed && (hasError ? 'text-primary-500' : 'text-gray-500'),
          )}
        >
          {helper}
        </p>
      )}
    </div>
  );
}
