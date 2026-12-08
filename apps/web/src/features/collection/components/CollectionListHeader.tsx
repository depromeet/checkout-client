import Link from 'next/link';

import { AppBar } from '@/components/app-bar/AppBar';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import type { ItemFilter } from '@/features/collection/api/get-items.schema';
import { ROUTES } from '@/lib/routes';

export const COLLECTION_LIST_COPY = {
  ALL: {
    title: '전체',
    description: '지금까지 담아둔 모든 정보예요.',
    summary: '모아둔 정보',
  },
  UNCONFIRMED: {
    title: '미확인',
    description: '담아두었던 정보를 하나씩 꺼내보세요.',
    summary: '아직 열어보지 않은 정보',
  },
  BOOKMARKED: {
    title: '북마크',
    description: '다시 보고 싶은 정보만 모았어요.',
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
    <>
      <AppBar
        leading={
          <Link
            href={ROUTES.collection}
            aria-label="컬렉션으로 돌아가기"
            className="flex size-dimension-40 shrink-0 items-center justify-center rounded-icon-button-radius text-text-neutral focus-visible:outline-2 focus-visible:outline-text-strong"
          >
            <CaretLeftIcon className="size-dimension-20" />
          </Link>
        }
      >
        {title}
      </AppBar>
      <p className="px-20 typo-label-1-normal-regular text-text-alternative">
        {description}
      </p>
    </>
  );
}
