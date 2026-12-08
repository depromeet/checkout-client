/**
 * 시안 `Text Area` (Depromeet19 Design System · 🧩 Components) 를 따른다 — 여러 줄 입력 칸.
 * State 는 Text Field 와 같게 브라우저 · ARIA 상태로(C-58): Focused → `focus-within:`, Error → `aria-invalid`, Disabled → `disabled`.
 * 레이블 · 도움말은 `label` · `helper`, 레이블이 없으면 `aria-label` 필수(C-43).
 * 글자 수 카운터(시안 "on-off")는 `showCounter` + `maxLength` 로 켜고, 칸 아래 줄 왼쪽에 "입력한 수/최대" 로 보인다.
 * 카운터는 보이기만 하고 입력을 막지 않는다 — `maxLength` 를 `<textarea>` 에 넘기지 않는다(PRD IMPORT-01 메모: 200자를 넘어도 자르지 않고 알린다).
 * 세는 법이 입력 그대로의 길이와 다르면(서버가 앞뒤 공백을 빼고 세는 메모 등) 쓰는 쪽이 `count` 로 보일 수를 넘긴다.
 * 넘었을 때의 오류는 시안 Error 처럼 쓰는 쪽이 `aria-invalid` · `helper` 로 보인다 — 시안 Error 의 카운터는 회색 그대로다.
 * 전송 버튼(시안 "on-off", AI 채팅 입력창용)은 그려진 변형이 없어 아래 줄 오른쪽 자리 이름 슬롯 `send`(시안 레이어 `Bottom > Send`)로 받는다(C-59) —
 * "내용이 있을 때만 활성"은 버튼을 넣는 쪽이 `disabled` 로 정한다. 채팅 입력은 `ChatInput` 이 따로 있다.
 * 쓰는 토큰: 칸 `field/padding-x` · `spacing/12` · `field/radius` · `field/border(-focus)` · `spacing/8`, 색은 Text Field 와 같다.
 */
import { useId, useState } from 'react';
import type { ChangeEvent, ComponentProps, ReactNode } from 'react';

import { isInvalid } from '@/components/text-field/utils';
import { cn } from '@/lib/cn';

type TextAreaProps = Omit<
  ComponentProps<'textarea'>,
  'aria-label' | 'maxLength'
> & {
  /** 도움말 — `aria-invalid` 이면 오류 메시지로 빨갛게 보인다 */
  helper?: ReactNode;
  /** 아래 줄 오른쪽 — 시안 "전송 버튼 on-off" 자리(레이어 `Send`) */
  send?: ReactNode;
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
  showCounter = false,
  maxLength,
  count,
  id,
  value,
  defaultValue,
  onChange,
  disabled = false,
  className,
  ...props
}: TextAreaProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const hasError = isInvalid(props['aria-invalid']);
  // 값을 쓰는 쪽이 들고 있으면(value) 그 길이를, 아니면 입력할 때마다 센 길이를 쓴다
  const [typedLength, setTypedLength] = useState(
    String(defaultValue ?? '').length,
  );
  const typed = value === undefined ? typedLength : String(value).length;
  const length = count ?? typed;
  const hasBottom = showCounter || send !== undefined;

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setTypedLength(event.target.value.length);
    if (onChange !== undefined) onChange(event);
  };

  return (
    <div className={cn('flex flex-col gap-8', className)}>
      {label !== undefined && (
        <label
          htmlFor={inputId}
          className={cn(
            'typo-label-1-normal-medium',
            disabled ? 'text-disabled-fg' : 'text-text-neutral',
          )}
        >
          {label}
        </label>
      )}
      {/* ⚠️ C-56 예외: 칸 높이 120 은 크기 토큰에 없어 시안 값 그대로 쓴다 */}
      <div
        className={cn(
          'flex h-[120px] flex-col gap-8 rounded-field-radius px-field-padding-x py-12',
          disabled ? 'bg-disabled-bg' : 'bg-bg',
          hasError
            ? 'border-width-field-border-focus border-border-negative'
            : 'border-width-field-border border-border focus-within:border-width-field-border-focus focus-within:border-action',
        )}
      >
        <textarea
          id={inputId}
          value={value}
          defaultValue={defaultValue}
          disabled={disabled}
          onChange={handleChange}
          aria-describedby={helper === undefined ? undefined : helperId}
          className="min-h-0 flex-1 resize-none bg-transparent typo-body-1-normal-regular text-text-strong outline-none placeholder:text-text-assistive disabled:text-disabled-fg disabled:placeholder:text-disabled-fg"
          {...props}
        />
        {hasBottom && (
          <div className="flex items-center gap-8">
            {showCounter && (
              <p
                className={cn(
                  'min-w-0 flex-1 text-right typo-caption-1-regular',
                  disabled ? 'text-disabled-fg' : 'text-text-assistive',
                )}
              >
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
            disabled && 'text-disabled-fg',
            !disabled && (hasError ? 'text-negative' : 'text-text-alternative'),
          )}
        >
          {helper}
        </p>
      )}
    </div>
  );
}
