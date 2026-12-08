/**
 * 진열 칸 중 남는 칸의 대체 그래픽 (시안 "대체 그래픽" 1~4, 대시보드_정보 0).
 * 그래픽은 칸 자리마다 고정이다 — 왼쪽 위부터 1 책 · 2 선물 · 3 쇼핑백 · 4 OPEN 간판.
 * 저장물이 채워지면 그 자리의 그래픽을 대신한다 (디자인 답변).
 * 개수에 세지 않고 누를 수 없는 꾸밈이라 화면 낭독기에서 숨긴다.
 */
import Image from 'next/image';

import shelfFiller1 from '@/assets/collection/shelf-filler-1.svg';
import shelfFiller2 from '@/assets/collection/shelf-filler-2.svg';
import shelfFiller3 from '@/assets/collection/shelf-filler-3.svg';
import shelfFiller4 from '@/assets/collection/shelf-filler-4.svg';
import { cn } from '@/lib/cn';

interface ShelfFillerProps {
  /** 진열 칸 자리 (0부터) */
  position: number;
  className: string;
}

// 그래픽은 선반 판에 바로 올라가고, 왼쪽 자리는 시안 대시보드_정보 0 에서 잰 값이다
// ⚠️ C-56 예외: 대시보드_정보 0 대체 그래픽 왼쪽 자리(29 · 26 · 16 · 19px)
const FILLERS = [
  { src: shelfFiller1, width: 124, height: 117, left: 'left-[29px]' },
  { src: shelfFiller2, width: 106, height: 123, left: 'left-[26px]' },
  { src: shelfFiller3, width: 131, height: 159, left: 'left-16' },
  { src: shelfFiller4, width: 127, height: 129, left: 'left-[19px]' },
] as const;

export function ShelfFiller({ position, className }: ShelfFillerProps) {
  const filler = FILLERS[position % FILLERS.length];

  return (
    <div aria-hidden="true" className={cn('relative', className)}>
      <Image
        src={filler.src}
        alt=""
        width={filler.width}
        height={filler.height}
        className={cn('absolute bottom-0 max-w-none', filler.left)}
      />
    </div>
  );
}
