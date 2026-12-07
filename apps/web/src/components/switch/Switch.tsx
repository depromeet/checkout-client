/**
 * 디자인 시스템 시안(Depromeet19 Design System · 🧩 Components) `Switch` 세트를 따른다.
 * 변형: Size(Medium · Small) → `size`, 기본은 시안 기본 변형 Medium. Checked(Off · On) · State(Default · Disabled)는 상태라 props 를 따로 만들지 않고(C-57),
 * 옆 `Checkbox` 처럼 네이티브 체크박스(`role="switch"`)의 `checked` · `defaultChecked` · `onChange` · `disabled` 를 그대로 받는다(C-58 · C-62).
 * 시안에 글자가 없어 이름은 쓰는 쪽이 준다 — `aria-label`, 또는 `id` 와 `<label htmlFor>` · `aria-labelledby`.
 * 토큰: 반경 `radius/full` · 손잡이 `color/bg` + `Shadow/Drop/Small`.
 * - Medium: 높이 `dimension/32` · 폭 52 · 손잡이 26 / Small: 높이 `dimension/24` · 폭 40 · 손잡이 `dimension/20`
 * - Off: `color/border-strong` / On: `color/control-on` / Disabled Off: `color/disabled-bg` / Disabled On: `color/disabled-fg`
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

type SwitchSize = 'medium' | 'small';

interface SwitchProps extends Omit<
  ComponentProps<'input'>,
  'type' | 'size' | 'role'
> {
  /** 시안 기본 변형 Size=Medium */
  size?: SwitchSize;
}

// ⚠️ C-56 예외: Medium 폭 52 · 손잡이 26 · 손잡이 여백 3 — 시안에 토큰이 없다
const TRACK_SIZE_CLASS: Record<SwitchSize, string> = {
  medium: 'h-dimension-32 w-[52px]',
  small: 'h-dimension-24 w-dimension-40',
};

// 켜지면 손잡이가 (폭 - 높이)만큼 오른쪽으로 간다 — Medium 20 · Small 16
const KNOB_SIZE_CLASS: Record<SwitchSize, string> = {
  medium: 'left-[3px] size-[26px] peer-checked:translate-x-20',
  small: 'left-2 size-dimension-20 peer-checked:translate-x-16',
};

export function Switch({ size = 'medium', className, ...props }: SwitchProps) {
  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <input
        type="checkbox"
        role="switch"
        className={cn(
          'peer appearance-none rounded-full bg-border-strong checked:bg-control-on focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong disabled:bg-disabled-bg disabled:checked:bg-disabled-fg',
          TRACK_SIZE_CLASS[size],
        )}
        {...props}
      />
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-0 my-auto rounded-full bg-bg drop-shadow-small',
          KNOB_SIZE_CLASS[size],
        )}
      />
    </span>
  );
}
