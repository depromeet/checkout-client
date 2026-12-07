/**
 * 시안 `Text Field` (Depromeet19 Design System · 🧩 Components) 를 따른다 — 한 줄 입력 칸.
 * 시안 속성 State 는 props 가 아니라 브라우저 · ARIA 상태로(C-58): Focused → `focus-within:`, Filled → 입력한 값,
 * Error → `aria-invalid`(테두리 · 도움말이 빨강), Disabled → `disabled`.
 * 레이블 · 도움말(시안 "레이블/도움말 on-off")은 `label` · `helper` 로 받고, 없으면 그리지 않는다. 레이블이 없으면 `aria-label` 이 필수다(C-43).
 * 아이콘(시안 "아이콘 on-off")은 그려진 변형이 없어 칸 오른쪽 `trailing` 슬롯으로만 둔다(C-59).
 * 쓰는 토큰: 칸 `field/height` · `field/padding-x` · `field/radius` · `field/border(-focus)` · `spacing/8`,
 * 색 `color/bg` · `color/border` · 초점 `color/action` · 오류 `color/border-negative` · `color/negative`
 * · 글자 `color/text-strong` · `color/text-neutral` · `color/text-alternative` · `color/text-assistive` · 꺼짐 `color/disabled-bg` · `color/disabled-fg`.
 */
import { useId } from 'react';
import type { ComponentProps, ReactNode } from 'react';

import { isInvalid } from '@/components/text-field/utils';
import { cn } from '@/lib/cn';

type TextFieldProps = Omit<ComponentProps<'input'>, 'aria-label'> & {
  /** 도움말 — `aria-invalid` 이면 오류 메시지로 빨갛게 보인다 */
  helper?: ReactNode;
  /** 칸 오른쪽 — 시안 "아이콘 on-off" 자리 */
  trailing?: ReactNode;
} & (
    | { label: ReactNode; 'aria-label'?: never }
    | {
        label?: never;
        /** 보이는 레이블이 없을 때 화면 낭독기가 읽을 이름 (C-43) */
        'aria-label': string;
      }
  );

export function TextField({
  label,
  helper,
  trailing,
  id,
  type = 'text',
  disabled = false,
  className,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const hasError = isInvalid(props['aria-invalid']);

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
      <div
        className={cn(
          'flex h-dimension-field-height items-center gap-8 rounded-field-radius px-field-padding-x',
          disabled ? 'bg-disabled-bg' : 'bg-bg',
          hasError
            ? 'border-width-field-border-focus border-border-negative'
            : 'border-width-field-border border-border focus-within:border-width-field-border-focus focus-within:border-action',
        )}
      >
        <input
          id={inputId}
          type={type}
          disabled={disabled}
          aria-describedby={helper === undefined ? undefined : helperId}
          className="min-w-0 flex-1 bg-transparent typo-body-1-normal-regular text-text-strong outline-none placeholder:text-text-assistive disabled:text-disabled-fg disabled:placeholder:text-disabled-fg"
          {...props}
        />
        {trailing}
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
