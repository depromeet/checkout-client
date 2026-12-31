'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { CategoryArt } from '@/features/collection/components/CategoryArt';
import { useKoreaCalendarDay } from '@/features/collection/useKoreaCalendarDay';
import { attentionTitle, savedAgoLabel } from '@/features/collection/utils';
import type { ListCard } from '@/lib/api/get-items.schema';
import { collectionItemRoute } from '@/lib/routes';

interface AttentionCardProps {
  card: ListCard;
  /** 저장물 아래 할 일 — [다시 정리하기]나 메모 칸. 할 일이 없으면 null */
  children: ReactNode;
}

/**
 * 확인이 필요한 정보 카드 (시안 5804:26971 · 5804:27003). 위 줄을 누르면 상세로 간다.
 * 실패한 이유는 여기 쓰지 않고 상세에서 알린다 (PRD 4-1)
 */
export function AttentionCard({ card, children }: AttentionCardProps) {
  const now = useKoreaCalendarDay();

  return (
    <div className="flex flex-col gap-12 rounded-12 border border-gray-100 bg-white p-12">
      <Link
        href={collectionItemRoute(card.itemId, 'attention')}
        className="flex items-center gap-12 rounded-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
      >
        <span
          aria-hidden="true"
          className="relative size-dimension-48 shrink-0 overflow-hidden rounded-10 bg-gray-50"
        >
          <CategoryArt
            thumbnailUrl={card.thumbnailUrl}
            categoryCode={card.category === null ? 'ETC' : card.category.code}
            ratio="1:1"
            sizes="48px"
          />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="flex gap-4 typo-caption-1-medium text-gray-400">
            {card.platformName === null ? null : (
              <>
                <span className="truncate">{card.platformName}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <time dateTime={card.savedAt} className="shrink-0">
              {savedAgoLabel(card.savedAt, now)}
            </time>
          </span>
          <span className="truncate typo-body-1-reading-bold text-gray-800">
            {attentionTitle(card)}
          </span>
        </span>
        <span className="flex size-dimension-32 shrink-0 items-center justify-center text-gray-700">
          <CaretRightIcon className="size-dimension-16" />
        </span>
      </Link>
      {children}
    </div>
  );
}
