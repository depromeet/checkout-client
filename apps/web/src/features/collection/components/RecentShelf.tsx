'use client';

/**
 * 최근 담아둔 정보 — 간판 아래 진열 칸 4개, 두 칸씩 선반 둘 (INSIGHT-03 · PRD 4-3 최근 저장한 정보 진열, 시안 "진열대 / G안 한 줄 · 흘려쓰기").
 * 저장물 유형과 관계없이 최근 저장순 최대 4개. 저장물을 누르면 상세로 간다 (INSIGHT-04).
 * 남는 칸은 대체 그래픽 — 개수에 세지 않는다. 저장물이 0개면 4칸 모두 대체 그래픽이다.
 * + 가 붙은 대체 그래픽만 담기 메뉴를 연다(`ShelfFiller`).
 * 간판은 저장물이 0개면 OPEN, 1개 이상이면 DATA COLLECTION 이다 (시안 대시보드_정보 0 · 대시보드, 디자인 답변).
 */
import Image from 'next/image';
import { useId } from 'react';

import signCollection from '@/assets/collection/sign-collection.svg';
import signOpen from '@/assets/collection/sign-open.svg';
import { RecentShelfItem } from '@/features/collection/components/RecentShelfItem';
import { ShelfFiller } from '@/features/collection/components/ShelfFiller';
import { useShelfEntrance } from '@/features/collection/useShelfEntrance';
import { fillShelfSlots, type ShelfSlot } from '@/features/collection/utils';
import type { ItemCard } from '@/lib/api/collection-item.schema';

interface RecentShelfProps {
  recent: ItemCard[];
}

/** 선반 하나에 올리는 칸 수 */
const SLOTS_PER_SHELF = 2;

// ⚠️ C-56 예외: 진열대 / G안 한 줄 · 흘려쓰기 진열 칸 159×176px — 높이를 고정하지 않고 비율을 지켜,
// 화면이 넓어 칸이 넓어져도 납작해지지 않는다(#223)
const SLOT_HEIGHT_CLASS = 'aspect-[159/176] min-w-0 flex-1';

const ITEM_SLOT_CLASS = `flex ${SLOT_HEIGHT_CLASS} flex-col gap-6 overflow-hidden rounded-12 bg-white px-10 pt-10 shadow-normal-small`;

export function RecentShelf({ recent }: RecentShelfProps) {
  const titleId = useId();
  const sceneRef = useShelfEntrance();
  const slots = fillShelfSlots(recent);
  const shelves = [
    slots.slice(0, SLOTS_PER_SHELF),
    slots.slice(SLOTS_PER_SHELF),
  ];
  const sign = recent.length === 0 ? signOpen : signCollection;

  return (
    <section
      ref={sceneRef}
      aria-labelledby={titleId}
      className="flex flex-col gap-12 px-20 pt-32 pb-12"
    >
      <div className="flex items-center justify-between">
        <h2 id={titleId} className="typo-heading-2-bold text-gray-900">
          최근 담아둔 정보
        </h2>
        <span className="typo-label-2-regular text-gray-500">최근 담은 순</span>
      </div>
      {/* ⚠️ C-56 예외: 진열대 아래 여백(36px) · 간판과 선반 사이(21px) */}
      <div className="flex flex-col rounded-12 bg-gray-0 px-12 pb-[36px]">
        <div data-shelf-entrance-row className="overflow-hidden">
          {/* 저장물이 생기면 대기 중인 OPEN 모션 상태도 버린다. DATA COLLECTION은 정적으로 보인다. */}
          <Image
            key={recent.length === 0 ? 'open' : 'collection'}
            src={sign}
            alt=""
            width={256}
            height={74}
            loading="eager"
            data-shelf-entrance-part={recent.length === 0 ? '' : undefined}
            className="mx-auto motion-safe:data-[entrance=pending]:opacity-0 motion-safe:data-[entrance=playing]:animate-collection-sign"
          />
        </div>
        <div className="mt-[21px] flex flex-col gap-20">
          {shelves.map((shelf, shelfIndex) => (
            // 선반은 자리가 고정된 두 줄이라 자리 번호가 곧 키다
            <div key={shelfIndex} className="flex flex-col">
              <ul data-shelf-entrance-row className="flex items-end gap-12">
                {shelf.map((slot) => (
                  // 칸 폭을 썸네일 스택 크기의 기준(`cqw`)으로 쓴다
                  <li
                    key={slotKey(slot)}
                    className="@container flex min-w-0 flex-1"
                  >
                    {slot.kind === 'item' ? (
                      <RecentShelfItem
                        item={slot.item}
                        className={ITEM_SLOT_CLASS}
                      />
                    ) : (
                      <ShelfFiller
                        position={slot.position}
                        addButton={slot.addButton}
                        className={SLOT_HEIGHT_CLASS}
                      />
                    )}
                  </li>
                ))}
              </ul>
              <div aria-hidden="true" className="h-6 rounded-4 bg-gray-400" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function slotKey(slot: ShelfSlot) {
  return slot.kind === 'item'
    ? `item-${slot.item.itemId}`
    : `filler-${slot.position}`;
}
