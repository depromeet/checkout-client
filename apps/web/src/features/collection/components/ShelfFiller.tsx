/**
 * 진열 칸 중 남는 칸의 대체 그래픽 — 실루엣 (시안 대시보드_정보 0 · 저장물 4개 미만, 디자인 답변 12/8).
 * 그래픽은 칸 자리마다 고정이다 — 왼쪽 위부터 1 책 · 2 선물 · 3 쇼핑백 · 4 TV.
 * 저장물이 채워지면 그 자리의 그래픽을 대신한다.
 * + 를 얹은 칸만 가져오기 탭으로 가는 링크다. 나머지는 누를 수 없는 꾸밈이라 화면 낭독기에서 숨긴다.
 * 저장물 0개일 때 첫 칸 밖의 + 칸(`pointerOnly`)은 마우스 · 터치로만 누르고, 화면 낭독기 · Tab 순서에서는 뺀다
 * — 같은 이름 링크가 여러 번 들리지 않게 (리뷰 반영).
 */
import Image from 'next/image';
import Link from 'next/link';

import shelfFillerBag from '@/assets/collection/shelf-filler-bag.svg';
import shelfFillerBook from '@/assets/collection/shelf-filler-book.svg';
import shelfFillerGift from '@/assets/collection/shelf-filler-gift.svg';
import shelfFillerPlus from '@/assets/collection/shelf-filler-plus.svg';
import shelfFillerTv from '@/assets/collection/shelf-filler-tv.svg';
import type { ShelfAddLink } from '@/features/collection/utils';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/lib/routes';

interface ShelfFillerProps {
  /** 진열 칸 자리 (0부터) */
  position: number;
  /** + 를 얹고 가져오기 탭으로 가는 링크로 만들지 */
  addLink: ShelfAddLink;
  className: string;
}

/** + 한 변 */
const PLUS_SIZE = 16;

// 실루엣은 칸 가로 가운데, 바닥은 선반 판에 붙는다.
// + 는 실루엣 몸통(빨간 책 · 선물 상자 · 쇼핑백 몸통 · TV 화면)의 가운데다 — 에셋 도형 좌표에서 잰 값
// ⚠️ C-56 예외: 실루엣 크기, + 자리(실루엣 왼쪽 위 기준 px)
const FILLERS = [
  {
    src: shelfFillerBook,
    width: 109,
    height: 104,
    plus: 'top-[46px] left-[37px]',
  },
  {
    src: shelfFillerGift,
    width: 94,
    height: 109,
    plus: 'top-[66px] left-[38px]',
  },
  {
    src: shelfFillerBag,
    width: 115,
    height: 139,
    plus: 'top-[78px] left-[39px]',
  },
  { src: shelfFillerTv, width: 112, height: 113, plus: 'top-[39px] left-48' },
] as const;

export function ShelfFiller({
  position,
  addLink,
  className,
}: ShelfFillerProps) {
  const filler = FILLERS[position % FILLERS.length];
  const art = (
    <>
      <Image
        src={filler.src}
        alt=""
        width={filler.width}
        height={filler.height}
        className="block max-w-none"
      />
      {addLink === 'none' ? null : (
        <Image
          src={shelfFillerPlus}
          alt=""
          width={PLUS_SIZE}
          height={PLUS_SIZE}
          className={cn('absolute', filler.plus)}
        />
      )}
    </>
  );
  const artClass = 'absolute bottom-0 left-1/2 -translate-x-1/2';

  return (
    <div className={cn('relative', className)}>
      {addLink === 'none' ? (
        <div aria-hidden="true" className={artClass}>
          {art}
        </div>
      ) : (
        <Link
          href={ROUTES.import}
          aria-label="정보 가져오기"
          aria-hidden={addLink === 'pointerOnly' ? true : undefined}
          tabIndex={addLink === 'pointerOnly' ? -1 : undefined}
          className={cn(
            artClass,
            'rounded-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong',
          )}
        >
          {art}
        </Link>
      )}
    </div>
  );
}
