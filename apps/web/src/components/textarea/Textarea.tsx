/**
 * ⚠️ 임시 시안 값 — 시안 `Textinput/Textarea` 가 디자인 시스템에 등록되면 맞춘다(결정 기록 0008).
 * 시안 Size=Large: 안쪽 12 · 모서리 14 · 테두리 `Status/Border`(= gray-500 16%) · 글자 `Label 1/Reading - Regular`.
 * 안내 글자는 `Foreground/Neutral/Tertiary`(= gray-700 61%). 입력한 글자 색은 Textfield 와 같게 gray-900.
 * 글 칸 아래 줄은 디자인 시스템 `Text Area` 의 `Bottom` 레이어 자리 이름으로 받는다(C-59): 왼쪽 `counter`(시안 `Counter` — 글자 수 `Badge` Small, 메모 입력)
 * · 오른쪽 `send`(시안 `Send` — 보내기 `IconButton` Small, 질문 입력).
 * 시안 바탕(`Effect/Transparent/Primary` + 흐림)은 Textfield 처럼 흐림 값이 토큰에 없어 옮기지 않았다.
 * 높이는 시안에서 글자만큼 늘어나지만(Resize=Normal) 그 규칙 값이 없어, 줄 수는 쓰는 쪽이 `rows` 로 정한다.
 */
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface TextareaProps extends Omit<ComponentProps<'textarea'>, 'aria-label'> {
  /** 보이는 라벨이 없어 화면 낭독기가 읽을 이름 (C-43) */
  'aria-label': string;
  /** 아래 줄 왼쪽 글자 수 자리 (시안 `Counter`) */
  counter?: ReactNode;
  /** 아래 줄 오른쪽 보내기 자리 (시안 `Send`) */
  send?: ReactNode;
}

/** `count > 0 && <배지 />` 처럼 false · null 이 오면 빈 아래 줄을 그리지 않는다 */
function hasContent(node: ReactNode) {
  return node !== undefined && node !== null && typeof node !== 'boolean';
}

export function Textarea({
  counter,
  send,
  className,
  ...props
}: TextareaProps) {
  const hasBottom = hasContent(counter) || hasContent(send);

  return (
    // ⚠️ C-56 예외: 모서리 14 는 토큰 파일에 없어 시안 값 그대로 쓴다
    <div
      className={cn(
        'flex flex-col gap-12 rounded-[14px] border border-gray-500/16 p-12 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-gray-900',
        className,
      )}
    >
      <textarea
        className="resize-none bg-transparent px-4 typo-label-1-reading-regular text-gray-900 outline-none placeholder:text-gray-700/61"
        {...props}
      />
      {hasBottom && (
        <div className="flex items-center gap-8">
          <div className="flex min-w-0 flex-1 items-center gap-8">
            {counter}
          </div>
          {send}
        </div>
      )}
    </div>
  );
}
