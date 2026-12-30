import { cn } from '@/lib/cn';

interface ButtonSpinnerProps {
  /** 버튼 크기에 맞춘다 — Medium 20 · Small 16 */
  size: 16 | 20;
}

const SIZE_CLASS = {
  16: 'size-dimension-16',
  20: 'size-dimension-20',
} as const;

/**
 * 기다리는 동안 버튼 글자 대신 도는 고리 — 색은 버튼 글자색을 따른다 (시안 5804:27748, 디자인 프로토타입 12/30).
 * 글자가 없어지니 버튼에 `aria-label` 로 하는 일을 적는다
 */
export function ButtonSpinner({ size }: ButtonSpinnerProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'block animate-spin rounded-full border-2 border-current border-l-transparent motion-reduce:animate-none',
        SIZE_CLASS[size],
      )}
    />
  );
}
