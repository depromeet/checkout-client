import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const isDimension = (value: string) => /^dimension-\d+$/.test(value);

/**
 * 디자인 토큰(`src/styles/tokens/tokens.css`)의 이름을 tailwind-merge 에 알린다.
 * 알리지 않으면 `rounded-12` + `rounded-full` 처럼 같은 속성의 토큰 클래스가 둘 다 남는다.
 */
const twMerge = extendTailwindMerge<'typo' | 'border-width-token'>({
  extend: {
    theme: {
      spacing: [(value: string) => /^\d+_\d+$/.test(value)],
      // 원값(`rounded-12`)과 컴포넌트 반경(`rounded-icon-button-radius-small` · `rounded-chat-input-send-radius`)
      radius: [(value: string) => /^\d+$|(^|-)radius(-|$)/.test(value)],
      shadow: [(value: string) => /^(normal|spread)-/.test(value)],
      'drop-shadow': ['xsmall', 'small', 'medium', 'large', 'xlarge'],
    },
    classGroups: {
      typo: [{ typo: [(value: string) => value.length > 0] }],
      // 테두리 두께 토큰(`border-width-field-border`) — 알리지 않으면 테두리 색으로 읽혀 `border-border` 에 지워진다
      'border-width-token': [
        { 'border-width': [(value: string) => value.length > 0] },
      ],
      size: [{ size: [isDimension] }],
      w: [{ w: [isDimension] }],
      h: [{ h: [isDimension] }],
    },
  },
});

/** 조건부 클래스를 합치고, 겹치는 Tailwind 클래스는 뒤의 것만 남긴다 (`px-2` + `px-4` → `px-4`) */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
