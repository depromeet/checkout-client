import Image from 'next/image';
import Link from 'next/link';

import cardBookmark from '@/assets/collection/card-bookmark.svg';
import cardTotal from '@/assets/collection/card-total.svg';
import cardUnconfirmed from '@/assets/collection/card-unconfirmed.svg';
import { ArrowUpRightIcon } from '@/components/icons/ArrowUpRightIcon';
import type { ItemSummary } from '@/features/collection/api/get-item-summary.schema';
import { savedAgoLabel } from '@/features/collection/utils';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/lib/routes';

interface SummaryCardsProps {
  summary: ItemSummary;
  now: Date;
}

const CARD_CLASS =
  'relative overflow-hidden rounded-12 p-16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong';

// 일러스트 자리는 시안 Collection (1) 현황 카드에서 잰 값이다
const SECONDARY_CARDS = [
  {
    key: 'total',
    href: ROUTES.collectionAll,
    title: '전체',
    description: '모아둔 모든 정보',
    colors: 'bg-fill-pressed text-text-strong',
    descriptionColor: 'text-text-neutral',
    art: {
      src: cardTotal,
      width: 53,
      height: 51,
      // ⚠️ C-56 예외: Collection (1) 전체 카드 일러스트 위치(위 79px)
      className: 'top-[79px] right-16',
    },
  },
  {
    key: 'bookmarked',
    href: ROUTES.collectionBookmarked,
    title: '북마크',
    description: '다시 보고 싶은 정보',
    colors: 'bg-inverse-bg text-inverse-text',
    descriptionColor: 'text-inverse-text',
    art: {
      src: cardBookmark,
      width: 34,
      height: 50,
      // ⚠️ C-56 예외: Collection (1) 북마크 카드 일러스트 위치(위 68px)
      className: 'top-[68px] right-20',
    },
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
        <span className="mt-4 typo-label-2-regular">
          아직 열어보지 않은 정보
        </span>
        <span className="block pt-14 typo-title-1-bold text-on-primary">
          {unconfirmed.count}
        </span>
        {unconfirmed.lastSavedAt === null ? null : (
          <span className="typo-label-2-regular">
            {savedAgoLabel(unconfirmed.lastSavedAt, now)}
          </span>
        )}
        {/*
          ⚠️ 미확인 저장물 중 썸네일이 있는 최근 1개를 폴더 모양으로 넣는다(디자인 답변). 마스크 · 앞판 에셋이 들어오기 전까지
          미확인 개수와 관계없이 빈 폴더를 그린다 — 썸네일(`thumbnailUrls`)은 아직 그리지 않는다
        */}
        <Image
          src={cardUnconfirmed}
          alt=""
          width={134}
          height={106}
          className="absolute bottom-20 left-1/2 -translate-x-1/2"
        />
      </Link>
      <div className="flex flex-col gap-12">
        {SECONDARY_CARDS.map((card) => (
          // ⚠️ C-56 예외: Collection (1) 전체·북마크 카드 높이(136px)
          <Link
            key={card.key}
            href={card.href}
            className={cn(CARD_CLASS, 'h-[136px]', card.colors)}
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
            <Image
              src={card.art.src}
              alt=""
              width={card.art.width}
              height={card.art.height}
              className={cn('absolute', card.art.className)}
            />
          </Link>
        ))}
      </div>
    </nav>
  );
}
