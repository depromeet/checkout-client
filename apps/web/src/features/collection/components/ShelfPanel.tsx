import type { ReactNode } from 'react';

interface ShelfPanelProps {
  /** 앞판 뒤로 흐리게 비칠 그림 — 카드에 놓인 그림과 같은 것. 불러오는 동안에는 null */
  art: ReactNode;
  children: ReactNode;
}

/**
 * 카테고리 카드의 앞판 — 오른쪽 위가 접힌 반투명 폴더 (시안 5804:26610). 카드(`relative`) 바닥에 붙는다.
 * 뒤 그림은 `backdrop-filter` 로 비추지 않고 같은 그림을 흐리게 한 번 더 깐다 — 접힌 모양으로 자르면서 그림자도 그 모양대로
 * 내려면 바깥에 `filter` 가 필요한데, 그 안에서는 `backdrop-filter` 가 바깥 그림을 읽지 못한다.
 */
export function ShelfPanel({ art, children }: ShelfPanelProps) {
  return (
    // ⚠️ C-56 예외: 시안 앞판 높이 79px · 접힌 모서리 16×11px. 그림자는 `shadow/glass-clear` 와 같은 값이다 —
    // 상자 그림자는 접힌 모양을 따르지 않아 filter 로 쓴다(filter 의 흐림은 상자 그림자의 절반 값)
    <div className="absolute inset-x-0 bottom-0 h-[79px] [filter:drop-shadow(0_4px_10px_#17171712)_drop-shadow(0_0_25px_#17171712)]">
      <div className="relative h-full overflow-hidden bg-gray-0 [clip-path:polygon(0_0,calc(100%_-_16px)_0,100%_11px,100%_100%,0_100%)]">
        {art === null ? null : (
          // 카드 위쪽에 놓인 그림과 자리가 이어지게 앞판 높이의 나머지(117 - 79)만큼 올린다
          <div
            aria-hidden="true"
            className="absolute -top-[38px] left-1/2 h-[116px] w-[93px] -translate-x-1/2 border-2 border-white blur-glass-clear"
          >
            <div className="relative size-full">{art}</div>
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-b from-gray-0/70 to-gray-0 to-40%" />
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}
