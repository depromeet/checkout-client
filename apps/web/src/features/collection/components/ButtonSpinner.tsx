import { cn } from '@/lib/cn';

interface ButtonSpinnerProps {
  /** 버튼 크기에 맞춘다 — Large 24 · Medium 20 · Small 16 */
  size: 16 | 20 | 24;
}

const SIZE_CLASS = {
  16: 'size-dimension-16',
  20: 'size-dimension-20',
  24: 'size-dimension-24',
} as const;

/**
 * 기다리는 동안 버튼 글자 대신 도는 고리 — 그림은 시안 `Button` State=Loading(2981:21974) 의 것이고 0.8초에 한 바퀴 돈다(6889:12970).
 * 색은 버튼 글자색을 따른다. 글자가 없어지니 버튼에 `aria-label` 로 하는 일을 적는다
 */
export function ButtonSpinner({ size }: ButtonSpinnerProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 20 20"
      fill="none"
      className={cn(
        'animate-[spin_800ms_linear_infinite] motion-reduce:animate-none',
        SIZE_CLASS[size],
      )}
    >
      <path
        d="M10 1.5a8.5 8.5 0 1 1-8.5 8.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
