import Image from 'next/image';
import Link from 'next/link';

import shelfPick from '@/assets/collection/shelf-pick.svg';
import { CategoryArt } from '@/features/collection/components/CategoryArt';
import { ShelfPanel } from '@/features/collection/components/ShelfPanel';
import { formatCount, type ShelfCategory } from '@/features/collection/utils';
import { collectionCategoryRoute } from '@/lib/routes';

interface CategoryShelfCardProps {
  category: ShelfCategory;
}

/** 진열대의 카테고리 한 칸 — 그림 · 개수 · 이름 (INSIGHT-03, 시안 5804:26606 · 5804:26616) */
export function CategoryShelfCard({ category }: CategoryShelfCardProps) {
  const art = (
    <CategoryArt
      thumbnailUrl={category.thumbnailUrl}
      categoryCode={category.code}
      ratio="3:4"
      sizes="93px"
    />
  );

  return (
    // ⚠️ C-56 예외: 시안 카드 높이 117px · 그림 93×116px(흰 테두리 포함). 칸이 넓어져도 그림은 가운데에 같은 크기로 둔다
    <Link
      href={collectionCategoryRoute(category.code)}
      className="relative block h-[117px] text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
    >
      <span
        aria-hidden="true"
        className="absolute top-0 left-1/2 h-[116px] w-[93px] -translate-x-1/2 overflow-hidden rounded-10 border-2 border-white bg-gray-100"
      >
        {art}
      </span>
      <ShelfPanel art={art}>
        {category.isPick ? (
          <Image
            src={shelfPick}
            alt="PICK"
            width={35}
            height={17}
            className="absolute top-10 right-12"
          />
        ) : (
          <span
            aria-hidden="true"
            className="absolute top-12 right-10 size-8 rounded-full bg-gray-300"
          />
        )}
        {/* 오른쪽은 12 — 16 이면 폭 360px 휴대폰에서 "쿠폰·티켓·기프티콘"이 1px 모자라 잘린다 */}
        <span className="flex flex-col gap-2 pt-16 pr-12 pl-16">
          <span className="typo-title-3-bold">
            {formatCount(category.count)}
          </span>{' '}
          <span className="truncate typo-label-2-bold">{category.name}</span>
        </span>
      </ShelfPanel>
    </Link>
  );
}
