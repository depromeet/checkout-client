/**
 * 최근 담아둔 정보 — 진열 칸 4개, 두 칸씩 선반 둘 (INSIGHT-03 · PRD 4-3 최근 저장한 정보 진열, 시안 "진열대 / G안 한 줄 · 흘려쓰기").
 * 저장물 유형과 관계없이 최근 저장순 최대 4개. 저장물을 누르면 상세로 간다 (INSIGHT-04).
 * 남는 칸은 대체 그래픽 — 개수에 세지 않고 누를 수 없다. 저장물이 0개면 4칸 모두 대체 그래픽이다.
 * ⚠️ 썸네일 뒤 겹친 카드 · 유형 B · C 의 폴더 그래픽 · 대체 그래픽은 시안 작업 중이라 자리만 잡았다.
 */
import { useId } from 'react';

import type { ItemCard } from '@/features/collection/api/collection-item.schema';
import { RecentShelfItem } from '@/features/collection/components/RecentShelfItem';
import { fillShelfSlots, type ShelfSlot } from '@/features/collection/utils';

interface RecentShelfProps {
  recent: ItemCard[];
}

/** 선반 하나에 올리는 칸 수 */
const SLOTS_PER_SHELF = 2;

// ⚠️ C-56 예외: 시안 진열 칸 높이 176 은 크기 토큰에 없어 시안 값 그대로 쓴다
const SLOT_CLASS =
  'flex h-[176px] min-w-0 flex-1 flex-col gap-6 overflow-hidden rounded-12 bg-bg px-10 pt-10 shadow-normal-small';

export function RecentShelf({ recent }: RecentShelfProps) {
  const titleId = useId();
  const slots = fillShelfSlots(recent);
  const shelves = [
    slots.slice(0, SLOTS_PER_SHELF),
    slots.slice(SLOTS_PER_SHELF),
  ];

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-12 px-20 pt-32 pb-8"
    >
      <div className="flex items-center justify-between">
        <h2 id={titleId} className="typo-heading-2-bold text-text-strong">
          최근 담아둔 정보
        </h2>
        <span className="typo-label-2-regular text-text-alternative">
          최근 담은 순
        </span>
      </div>
      <div className="flex flex-col gap-20 rounded-12 bg-gray-0 px-12 pt-16 pb-20">
        <p className="px-4 typo-label-1-normal-bold text-text-strong">
          My Collection
        </p>
        {shelves.map((shelf, shelfIndex) => (
          // 선반은 자리가 고정된 두 줄이라 자리 번호가 곧 키다
          <div key={shelfIndex} className="flex flex-col">
            <ul className="flex items-end gap-12">
              {shelf.map((slot) => (
                <li key={slotKey(slot)} className="flex min-w-0 flex-1">
                  {slot.kind === 'item' ? (
                    <RecentShelfItem item={slot.item} className={SLOT_CLASS} />
                  ) : (
                    <div aria-hidden="true" className={SLOT_CLASS}>
                      <span className="mb-10 flex-1 rounded-8 bg-fill-pressed" />
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <div aria-hidden="true" className="h-6 rounded-4 bg-gray-400" />
          </div>
        ))}
      </div>
    </section>
  );
}

function slotKey(slot: ShelfSlot) {
  return slot.kind === 'item'
    ? `item-${slot.item.itemId}`
    : `filler-${slot.position}`;
}
