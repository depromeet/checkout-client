import Link from 'next/link';

import { ArrowUpRightIcon } from '@/components/icons/ArrowUpRightIcon';
import type { ItemSummary } from '@/features/collection/api/get-item-summary.schema';
import { ItemThumbnail } from '@/features/collection/components/ItemThumbnail';
import { savedAgoLabel } from '@/features/collection/utils';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/lib/routes';

interface SummaryCardsProps {
  summary: ItemSummary;
  now: Date;
}

const CARD_CLASS =
  'relative overflow-hidden rounded-12 p-16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong';

const SECONDARY_CARDS = [
  {
    key: 'total',
    href: ROUTES.collectionAll,
    title: '전체',
    description: '내 데이터 전체보기',
    colors: 'bg-fill-pressed text-text-strong',
    descriptionColor: 'text-text-neutral',
  },
  {
    key: 'bookmarked',
    href: ROUTES.collectionBookmarked,
    title: '북마크',
    description: '북마크한 정보보기',
    colors: 'bg-inverse-bg text-inverse-text',
    descriptionColor: 'text-inverse-text',
  },
] as const;

export function SummaryCards({ summary, now }: SummaryCardsProps) {
  const { unconfirmed } = summary;

  return (
    // ⚠️ C-56 예외: Collection (1) 현황 카드 배치(높이 284px, 열 비율 176.5:144.5)
    <nav
      aria-label="현황"
      className="grid h-[284px] grid-cols-[176.5fr_144.5fr] gap-12 px-20"
    >
      <Link
        href={ROUTES.collectionUnconfirmed}
        className={cn(CARD_CLASS, 'flex flex-col bg-primary text-text-strong')}
      >
        <span className="typo-headline-2-bold">미확인</span>
        <span className="mt-4 typo-label-2-regular">미확인 정보 꺼내보기</span>
        <span className="block pt-14 typo-title-1-bold text-on-primary">
          {unconfirmed.count}
        </span>
        {unconfirmed.lastSavedAt === null ? null : (
          <span className="typo-label-2-regular">
            {savedAgoLabel(unconfirmed.lastSavedAt, now)}
          </span>
        )}
        <div
          aria-hidden="true"
          className="mt-auto flex h-dimension-64 items-end justify-center gap-8 rounded-12 bg-bg/20 p-8"
        >
          {unconfirmed.thumbnailUrls.map((thumbnailUrl, index) => (
            <ItemThumbnail
              // 썸네일은 서버가 정한 순서의 고정된 최대 두 칸이다.
              key={index}
              thumbnailUrl={thumbnailUrl}
              sizes="48px"
              className="size-dimension-48 rounded-8 border-2 border-bg"
            />
          ))}
        </div>
      </Link>
      <div className="flex flex-col gap-12">
        {SECONDARY_CARDS.map((card) => (
          // ⚠️ C-56 예외: Collection (1) 전체·북마크 카드 높이(134px)
          <Link
            key={card.key}
            href={card.href}
            className={cn(CARD_CLASS, 'h-[134px]', card.colors)}
          >
            <span className="flex flex-col gap-4">
              <span className="typo-headline-2-bold">{card.title}</span>
              <span
                className={cn('typo-label-2-regular', card.descriptionColor)}
              >
                {card.description}
              </span>
            </span>
            <span className="block pt-14 typo-title-1-bold">
              {summary[card.key].count}
            </span>
            <ArrowUpRightIcon className="absolute top-16 right-16 size-dimension-20" />
            <span
              aria-hidden="true"
              className="absolute right-16 bottom-16 size-dimension-48 rounded-8 bg-bg/40"
            />
          </Link>
        ))}
      </div>
    </nav>
  );
}
