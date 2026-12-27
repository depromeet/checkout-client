/**
 * 진열 칸 중 남는 칸의 대체 그래픽 — 실루엣 (시안 대시보드_정보 0 · 저장물 4개 미만, 디자인 답변 12/8).
 * 그래픽은 칸 자리마다 고정이다 — 왼쪽 위부터 1 책 · 2 선물 · 3 쇼핑백 · 4 TV.
 * 저장물이 채워지면 그 자리의 그래픽을 대신한다.
 * + 를 얹은 칸만 담기 메뉴를 여는 버튼이다. 나머지는 누를 수 없는 꾸밈이라 화면 낭독기에서 숨긴다.
 * 저장물 0개일 때 첫 칸 밖의 + 칸(`pointerOnly`)은 마우스 · 터치로만 누르고, 화면 낭독기 · Tab 순서에서는 뺀다
 * — 같은 이름 버튼이 여러 번 들리지 않게 (리뷰 반영).
 * 자리 · + 는 시안(대시보드 — 저장물 0개 3657:49226) 그대로, + 는 24 틀 기준이다(디자인 답변 12/10).
 * 진열 칸 폭(`@container`)에 비례해 커진다 — 칸이 넓어져도 칸과 그래픽의 비율이 같다(#223).
 */
import Image from 'next/image';

import shelfFillerBag from '@/assets/collection/shelf-filler-bag.svg';
import shelfFillerBook from '@/assets/collection/shelf-filler-book.svg';
import shelfFillerGift from '@/assets/collection/shelf-filler-gift.svg';
import shelfFillerPlus from '@/assets/collection/shelf-filler-plus.svg';
import shelfFillerTv from '@/assets/collection/shelf-filler-tv.svg';
import { useCollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import type { ShelfAddButton } from '@/features/collection/utils';
import { cn } from '@/lib/cn';

interface ShelfFillerProps {
  /** 진열 칸 자리 (0부터) */
  position: number;
  /** + 를 얹고 담기 메뉴를 여는 버튼으로 만들지 */
  addButton: ShelfAddButton;
  className: string;
}

// ⚠️ C-56 예외: 칸(159×176) 안 그래픽 · + 자리를 칸 폭에 대한 비율(cqw)로 쓴다. 바닥은 모두 칸 바닥(선반 판)에 붙는다.
// 그래픽 에셋 왼쪽 위(px) — 책 (36, 72) · 선물 (32, 67) · 쇼핑백 (32, 37) · TV (26, 63). 시안 그림(2배)에서 잰 그림 범위에
// 에셋 안 그림 범위를 맞춘 값이다 — 시안 그룹 좌표는 테두리 선을 빼고 재 에셋과 몇 px 어긋난다.
// + 는 시안 Icon/plus 24 틀 자리(칸 기준) 책 (69.6, 116.6) · 선물 (67.5, 115.4) · 쇼핑백 · TV (70.5, 99) 를 그래픽 왼쪽 위 기준으로 옮긴 값
const FILLERS = [
  {
    src: shelfFillerBook,
    width: 109,
    height: 104,
    art: 'left-[22.64cqw] w-[68.55cqw]',
    plus: 'top-[28.05cqw] left-[21.13cqw]',
  },
  {
    src: shelfFillerGift,
    width: 94,
    height: 109,
    art: 'left-[20.13cqw] w-[59.12cqw]',
    plus: 'top-[30.44cqw] left-[22.33cqw]',
  },
  {
    src: shelfFillerBag,
    width: 115,
    height: 139,
    art: 'left-[20.13cqw] w-[72.33cqw]',
    plus: 'top-[38.99cqw] left-[24.21cqw]',
  },
  {
    src: shelfFillerTv,
    width: 112,
    height: 113,
    art: 'left-[16.35cqw] w-[70.44cqw]',
    plus: 'top-[22.64cqw] left-[27.99cqw]',
  },
] as const;

/** + 틀 한 변 — 시안 Icon/plus 24 */
const PLUS_SIZE = 24;
/** index.html의 각 줄: 왼쪽은 0.15초, 오른쪽은 0.22초 더 늦춘다. */
const ENTRANCE_DELAYS = ['0.15s', '0.37s'];

export function ShelfFiller({
  position,
  addButton,
  className,
}: ShelfFillerProps) {
  const addMenu = useCollectionAddMenu();
  const filler = FILLERS[position % FILLERS.length];
  const art = (
    <>
      <Image
        src={filler.src}
        alt=""
        width={filler.width}
        height={filler.height}
        loading="eager"
        className="block h-auto w-full"
      />
      {addButton === 'none' ? null : (
        <Image
          src={shelfFillerPlus}
          alt=""
          width={PLUS_SIZE}
          height={PLUS_SIZE}
          loading="eager"
          // ⚠️ C-56 예외: + 틀 24px 의 칸 폭 비율
          className={cn('absolute size-[15.09cqw]', filler.plus)}
        />
      )}
    </>
  );
  const artClass = cn(
    'absolute bottom-0 motion-safe:data-[entrance=pending]:opacity-0 motion-safe:data-[entrance=playing]:animate-collection-place',
    filler.art,
  );
  const entranceStyle = {
    animationDelay: ENTRANCE_DELAYS[position % ENTRANCE_DELAYS.length],
  };

  return (
    <div className={cn('relative', className)}>
      {addButton === 'none' ? (
        <div
          aria-hidden="true"
          className={artClass}
          data-shelf-entrance-part
          style={entranceStyle}
        >
          {art}
        </div>
      ) : (
        <button
          type="button"
          data-shelf-entrance-part
          style={entranceStyle}
          aria-label="정보 가져오기"
          aria-haspopup="dialog"
          aria-hidden={addButton === 'pointerOnly' ? true : undefined}
          tabIndex={addButton === 'pointerOnly' ? -1 : undefined}
          onClick={addMenu.open}
          className={cn(
            artClass,
            'rounded-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900',
          )}
        >
          {art}
        </button>
      )}
    </div>
  );
}
