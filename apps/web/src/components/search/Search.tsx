/**
 * 시안 `Search` (Depromeet19 Design System · 🧩 Components) 를 따른다 — 돋보기 아이콘이 붙은 검색 칸.
 * State 는 props 가 아니라 상태로(C-58): Focused → `focus-within:`, Filled → `value` 가 비지 않았을 때 지우기 아이콘(`Icon/x`)이 보인다.
 * 지우기는 값을 쓰는 쪽이 비우므로 `value` 와 `onClear` 를 받는다. 시안에 글자 레이블이 없어 `aria-label` 이 필수다(C-43).
 * 쓰는 토큰: 칸 `search/height` · `search/radius` · `spacing/12` · `spacing/8`, 색 `color/fill-tonal` · 초점 `color/action`
 * · 아이콘 `color/text-alternative` · 지우기 `color/text-assistive` · 글자 `color/text-strong` · `color/text-assistive`, 크기 `dimension/20` · `dimension/18`.
 */
import { useRef } from 'react';
import type { ComponentProps } from 'react';

import { MagnifyingGlassIcon } from '@/components/icons/MagnifyingGlassIcon';
import { XIcon } from '@/components/icons/XIcon';
import { cn } from '@/lib/cn';

interface SearchProps extends Omit<
  ComponentProps<'input'>,
  'type' | 'value' | 'aria-label'
> {
  value: string;
  /** 지우기 아이콘을 눌렀을 때 — 쓰는 쪽이 `value` 를 비운다 */
  onClear: () => void;
  /** 화면 낭독기가 읽을 이름 (C-43) */
  'aria-label': string;
}

export function Search({ value, onClear, className, ...props }: SearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    onClear();
    // 지운 뒤 바로 다시 입력하도록 칸에 초점을 돌려준다
    if (inputRef.current !== null) inputRef.current.focus();
  };

  return (
    // ⚠️ C-56 예외: 초점 테두리 1.5 는 Search 토큰이 없다 — 늘 투명 테두리를 둬 초점 때 크기가 흔들리지 않게 한다
    <div
      className={cn(
        'flex h-dimension-search-height items-center gap-8 rounded-search-radius border-[1.5px] border-transparent bg-fill-tonal px-12 focus-within:border-action',
        className,
      )}
    >
      <MagnifyingGlassIcon className="size-dimension-20 shrink-0 text-text-alternative" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        className="min-w-0 flex-1 bg-transparent typo-body-2-normal-regular text-text-strong outline-none placeholder:text-text-assistive [&::-webkit-search-cancel-button]:appearance-none"
        {...props}
      />
      {value !== '' && (
        // 시안 설명 "지우기 아이콘" 의 이름을 그대로 쓴다
        <button
          type="button"
          aria-label="지우기"
          onClick={handleClear}
          className="flex shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-text-strong"
        >
          <XIcon className="size-dimension-18 text-text-assistive" />
        </button>
      )}
    </div>
  );
}
