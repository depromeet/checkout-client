/**
 * 디자인 시스템 시안(Depromeet19 Design System · 🧩 Components) `Checkbox` 세트를 따른다.
 * 변형: Size(Medium · Small) → `size`, 기본은 시안 기본 변형 Medium. Checked(Off · On · Indeterminate) · State(Default · Disabled)는 상태라 props 를 따로 만들지 않고(C-57)
 * 네이티브 체크박스의 `checked` · `defaultChecked` · `onChange` · `disabled` 를 그대로 받는다(C-58 · C-62). Indeterminate 만 HTML 속성이 없어 `indeterminate` 로 받는다.
 * 토큰: 상자 `dimension/20 · 16` · 반경 `checkbox/radius` · 상자와 글자 사이 `spacing/8`.
 * - Off: 바탕 `color/bg` · 테두리 `color/border-strong` / Disabled: 바탕 `color/disabled-bg` · 테두리 `color/border`
 * - On · Indeterminate: 바탕 `color/control-on` · 표시 `color/on-control` / Disabled: 바탕 `color/disabled-fg`
 * - 글자 Medium `Body 2 Normal/Regular` · Small `Label 1 Normal/Regular`, `color/text-strong` / Disabled `color/disabled-fg`
 * 표시(Mark) 모양은 시안 벡터 경로를 받지 못해 크기 · 선 굵기만 시안대로 두고 꺾은선 · 가로줄로 그렸다.
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

type CheckboxSize = 'medium' | 'small';

interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type' | 'size'> {
  /** 시안 기본 변형 Size=Medium */
  size?: CheckboxSize;
  /** 시안 Checked=Indeterminate — 일부만 골랐을 때. 켜져 있으면 `checked` 보다 먼저 보인다 */
  indeterminate?: boolean;
}

interface MarkSize {
  width: number;
  height: number;
  stroke: number;
}

const BOX_SIZE_CLASS: Record<CheckboxSize, string> = {
  medium: 'size-dimension-20',
  small: 'size-dimension-16',
};

const LABEL_CLASS: Record<CheckboxSize, string> = {
  medium: 'typo-body-2-normal-regular',
  small: 'typo-label-1-normal-regular',
};

// 시안 Mark 벡터 크기 · 선 굵기 — Medium 10×7 · 2, Small 8×5 · 1.5
const MARK: Record<CheckboxSize, MarkSize> = {
  medium: { width: 10, height: 7, stroke: 2 },
  small: { width: 8, height: 5, stroke: 1.5 },
};

const MARK_CLASS =
  'pointer-events-none absolute inset-0 m-auto hidden overflow-visible text-on-control';

export function Checkbox({
  size = 'medium',
  indeterminate = false,
  ref,
  className,
  children,
  ...props
}: CheckboxProps) {
  const mark = MARK[size];

  // indeterminate 는 HTML 속성이 없고 DOM 속성으로만 켤 수 있다 — 그려질 때마다 맞추고, 받은 ref 에도 넘긴다
  const handleRef = (node: HTMLInputElement | null) => {
    if (node !== null) node.indeterminate = indeterminate;
    if (typeof ref === 'function') ref(node);
    else if (ref !== null && ref !== undefined) ref.current = node;
  };

  return (
    <label
      className={cn(
        'flex items-center gap-8 text-text-strong has-disabled:text-disabled-fg',
        className,
      )}
    >
      <span className="relative flex shrink-0">
        {/* ⚠️ C-56 예외: 테두리 1.5 — 시안에 토큰이 없다 */}
        <input
          ref={handleRef}
          type="checkbox"
          className={cn(
            'peer appearance-none rounded-checkbox-radius border-[1.5px] border-border-strong bg-bg checked:border-0 checked:bg-control-on indeterminate:border-0 indeterminate:bg-control-on focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong disabled:border-border disabled:bg-disabled-bg disabled:checked:bg-disabled-fg disabled:indeterminate:bg-disabled-fg',
            BOX_SIZE_CLASS[size],
          )}
          {...props}
        />
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${mark.width} ${mark.height}`}
          width={mark.width}
          height={mark.height}
          fill="none"
          stroke="currentColor"
          strokeWidth={mark.stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(
            MARK_CLASS,
            'peer-checked:block peer-indeterminate:hidden',
          )}
        >
          <path
            d={`M0 ${mark.height / 2}L${mark.height / 2} ${mark.height}L${mark.width} 0`}
          />
        </svg>
        <svg
          aria-hidden="true"
          viewBox={`0 -1 ${mark.width} 2`}
          width={mark.width}
          height={2}
          fill="none"
          stroke="currentColor"
          strokeWidth={mark.stroke}
          strokeLinecap="round"
          className={cn(MARK_CLASS, 'peer-indeterminate:block')}
        >
          <path d={`M0 0H${mark.width}`} />
        </svg>
      </span>
      <span className={LABEL_CLASS[size]}>{children}</span>
    </label>
  );
}
