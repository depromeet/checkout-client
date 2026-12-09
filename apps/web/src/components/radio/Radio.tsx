/**
 * 디자인 시스템 시안(1팀 파일 Design System 페이지) `Radio` 세트를 따른다.
 * 변형: Size(Medium · Small) → `size`, 기본은 시안 기본 변형 Medium. Checked(Off · On) · State(Default · Disabled)는 상태라 props 를 따로 만들지 않고(C-57)
 * 네이티브 라디오의 `name` · `value` · `checked` · `defaultChecked` · `onChange` · `disabled` 를 그대로 받는다(C-58 · C-62).
 * 시안에 여러 칸 묶음 컴포넌트가 없어 칸 하나만 만든다 — 묶음은 쓰는 쪽이 `<fieldset>` 과 같은 `name` 으로 묶는다.
 * 토큰: 원 `dimension/20 · 16` · 반경 `radius/full` · 원과 글자 사이 `spacing/8`.
 * - Off: 바탕 `white` · 테두리 `gray/150` / Disabled: 바탕 `gray/50` · 테두리 `gray/100`
 * - On: 바탕 `primary/500` · 가운데 점(8 · 6) `white` / Disabled: 바탕 `gray/200`
 * - 글자 Medium `Body 2 Normal/Regular` · Small `Label 1 Normal/Regular`, `gray/900` / Disabled `gray/200`
 */
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

type RadioSize = 'medium' | 'small';

interface RadioProps extends Omit<ComponentProps<'input'>, 'type' | 'size'> {
  /** 시안 기본 변형 Size=Medium */
  size?: RadioSize;
}

const CIRCLE_SIZE_CLASS: Record<RadioSize, string> = {
  medium: 'size-dimension-20',
  small: 'size-dimension-16',
};

// 시안 Dot 에는 크기 토큰이 걸려 있지 않다 — 같은 값의 간격 토큰(`spacing/8 · 6`)을 쓴다
const DOT_SIZE_CLASS: Record<RadioSize, string> = {
  medium: 'size-8',
  small: 'size-6',
};

const LABEL_CLASS: Record<RadioSize, string> = {
  medium: 'typo-body-2-normal-regular',
  small: 'typo-label-1-normal-regular',
};

export function Radio({
  size = 'medium',
  className,
  children,
  ...props
}: RadioProps) {
  return (
    <label
      className={cn(
        'flex items-center gap-8 text-gray-900 has-disabled:text-gray-200',
        className,
      )}
    >
      <span className="relative flex shrink-0">
        {/* ⚠️ C-56 예외: 테두리 1.5 — 시안에 토큰이 없다 */}
        <input
          type="radio"
          className={cn(
            'peer appearance-none rounded-full border-[1.5px] border-gray-150 bg-white checked:border-0 checked:bg-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 disabled:border-gray-100 disabled:bg-gray-50 disabled:checked:bg-gray-200',
            CIRCLE_SIZE_CLASS[size],
          )}
          {...props}
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 m-auto hidden rounded-full bg-white peer-checked:block',
            DOT_SIZE_CLASS[size],
          )}
        />
      </span>
      <span className={LABEL_CLASS[size]}>{children}</span>
    </label>
  );
}
