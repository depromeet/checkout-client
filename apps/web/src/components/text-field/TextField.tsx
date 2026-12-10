/**
 * 시안 `Text Field` (1팀 파일 Design System 페이지) 를 따른다 — 한 줄 입력 칸.
 * 시안 속성 State 는 props 가 아니라 브라우저 · ARIA 상태로(C-58): Focused → `focus-within:`, Filled → 입력한 값,
 * Error → `aria-invalid`(테두리 · 도움말이 빨강), Disabled → `disabled`.
 * 누르면 안내를 띄워야 해 막을 수 없는 칸은 `aria-disabled` 로 Disabled 모양만 준다 — 입력은 쓰는 쪽이 `readOnly` 로 막는다(`looksDisabled`).
 * 레이블 · 도움말(시안 "레이블/도움말 on-off")은 `label` · `helper` 로 받고, 없으면 그리지 않는다. 레이블이 없으면 `aria-label` 이 필수다(C-43).
 * 아이콘(시안 "아이콘 on-off")은 그려진 변형이 없어 칸 오른쪽 `trailing` 슬롯으로만 둔다(C-59).
 * 쓰는 토큰: 칸 `dimension/48` · `spacing/16` · `radius/12` · `field/border(-focus)` · `spacing/8`,
 * 색 `white` · `gray/150` · 초점 `gray/900` · 오류 `primary/400` · `primary/500`
 * · 글자 `gray/900` · `gray/700` · `gray/500` · `gray/300` · 꺼짐 `gray/0` · `gray/200`.
 */
import { useId } from 'react';
import type { ComponentProps, ReactNode } from 'react';

import { isInvalid, looksDisabled } from '@/components/text-field/utils';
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
  const dimmed = looksDisabled(disabled, props['aria-disabled']);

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
          'flex h-dimension-48 items-center gap-8 rounded-12 px-16',
          dimmed ? 'bg-gray-0' : 'bg-white',
          hasError
            ? 'border-width-field-border-focus border-primary-400'
            : 'border-width-field-border border-gray-150',
          !hasError &&
            !dimmed &&
            'focus-within:border-width-field-border-focus focus-within:border-gray-900',
          dimmed && 'border-gray-100',
        )}
      >
        <input
          id={inputId}
          type={type}
          disabled={disabled}
          aria-describedby={helper === undefined ? undefined : helperId}
          className="min-w-0 flex-1 bg-transparent typo-body-1-normal-regular text-gray-900 outline-none placeholder:text-gray-300 disabled:text-gray-300 disabled:placeholder:text-gray-300 aria-disabled:text-gray-300"
          {...props}
        />
        {trailing}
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
