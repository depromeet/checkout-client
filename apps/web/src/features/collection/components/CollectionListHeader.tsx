import Link from 'next/link';

import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import type { ItemFilter } from '@/features/collection/api/get-items.schema';
import { ROUTES } from '@/lib/routes';

export const COLLECTION_LIST_COPY = {
  ALL: {
    title: '전체',
    description: '모아둔 관심사를 둘러보세요.',
    summary: '모아둔 정보',
  },
  UNCONFIRMED: {
    title: '미확인',
    description: '아직 열어보지 않은 정보가 모여 있어요.',
    summary: '아직 꺼내보지 않은 정보',
  },
  BOOKMARKED: {
    title: '북마크',
    description: '다시 보고 싶은 정보를 따로 모아두었어요.',
    summary: '북마크한 정보',
  },
} satisfies Record<
  ItemFilter,
  { title: string; description: string; summary: string }
>;

interface CollectionListHeaderProps {
  filter: ItemFilter;
}

export function CollectionListHeader({ filter }: CollectionListHeaderProps) {
  const { title, description } = COLLECTION_LIST_COPY[filter];

  return (
    <header>
      <div className="flex h-56 items-center gap-8 px-8 text-text-strong">
        <Link
          href={ROUTES.collection}
          aria-label="컬렉션으로 돌아가기"
          className="flex size-dimension-40 shrink-0 items-center justify-center rounded-8 focus-visible:outline-2 focus-visible:outline-text-strong"
        >
          <CaretLeftIcon className="size-dimension-24" />
        </Link>
        <h1 className="typo-body-1-normal-bold">{title}</h1>
      </div>
      <p className="px-20 typo-label-1-normal-regular text-text-alternative">
        {description}
      </p>
    </header>
  );
}
