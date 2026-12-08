'use client';

import Image from 'next/image';
import { useId } from 'react';

import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import folderArt from '@/assets/collection/card-total.svg';
import bookmarkArt from '@/assets/collection/list-bookmark-summary.svg';
import type { ItemFilter } from '@/features/collection/api/get-items.schema';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionBookmarkToast } from '@/features/collection/components/CollectionBookmarkToast';
import { CollectionItemCard } from '@/features/collection/components/CollectionItemCard';
import { CollectionListEmpty } from '@/features/collection/components/CollectionListEmpty';
import { COLLECTION_LIST_COPY } from '@/features/collection/components/CollectionListHeader';
import { CollectionListPagination } from '@/features/collection/components/CollectionListPagination';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import { useLocalCalendarDay } from '@/features/collection/useLocalCalendarDay';
import { cn } from '@/lib/cn';
import type { CollectionItemSource } from '@/lib/routes';

const LIST_SOURCE = {
  ALL: 'all',
  UNCONFIRMED: 'unconfirmed',
  BOOKMARKED: 'bookmarked',
} satisfies Record<ItemFilter, CollectionItemSource>;

interface CollectionListProps {
  filter: ItemFilter;
}

export function CollectionList({ filter }: CollectionListProps) {
  const query = useSuspenseInfiniteQuery(collectionQueries.list(filter));
  const titleId = useId();
  const { title, summary } = COLLECTION_LIST_COPY[filter];
  const count = query.data.pages[0].count;
  const items = query.data.pages.flatMap((page) => page.items);
  const now = useLocalCalendarDay();
  const isEmpty = items.length === 0 && !query.hasNextPage;

  const handleLoadMore = () => {
    void query.fetchNextPage({ cancelRefetch: false });
  };

  return (
    <div className="px-20 pt-16 pb-24">
      {/* ⚠️ C-56 예외: 목록 요약 카드 높이(104px, 3300:47311 · 47335 · 47359). */}
      <div className="relative mb-8 min-h-[104px] overflow-hidden rounded-12 bg-gray-50 p-20">
        <p className="typo-label-2-regular text-gray-500">{summary}</p>
        {count === null ? null : (
          <p className="pt-2 typo-title-1-bold text-gray-900">{count}개</p>
        )}
        {filter === 'BOOKMARKED' ? (
          // ⚠️ C-56 예외: 북마크 요약 일러스트 오른쪽 여백(28px · 0개는 38px, Figma 목록 · 0개 프레임).
          <Image
            src={bookmarkArt}
            alt=""
            className={cn(
              'absolute bottom-0',
              isEmpty ? 'right-[38px]' : 'right-[28px]',
            )}
          />
        ) : (
          // ⚠️ C-56 예외: 요약 폴더 일러스트(109×102px), 전체 위 28px, 미확인 0개 오른쪽 26px.
          <Image
            src={folderArt}
            alt=""
            width={109}
            height={102}
            className={cn(
              'absolute -scale-x-100',
              filter === 'ALL' ? 'top-[28px]' : 'top-20',
              filter === 'UNCONFIRMED' && isEmpty ? 'right-[26px]' : 'right-16',
            )}
          />
        )}
      </div>
      {isEmpty ? (
        <CollectionListEmpty filter={filter} />
      ) : (
        <section aria-labelledby={titleId} className="pt-16">
          <div className="mb-4 flex items-center justify-between gap-12">
            <h2 id={titleId} className="typo-label-1-normal-bold text-gray-900">
              {count === null ? title : `${title} ${count}개`}
            </h2>
            <span className="typo-label-2-regular text-gray-500">
              최근 담은 순
            </span>
          </div>
          <ul className="divide-y divide-gray-100">
            {items.map((item) => (
              <li key={item.itemId}>
                <CollectionItemCard
                  item={item}
                  source={LIST_SOURCE[filter]}
                  now={now}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      {query.isFetchNextPageError ? (
        <CollectionLoadError onRetry={handleLoadMore} />
      ) : null}
      {query.hasNextPage && !query.isFetching && !query.isFetchNextPageError ? (
        <CollectionListPagination onLoad={handleLoadMore} />
      ) : null}
      {query.isFetchingNextPage ? (
        <div aria-busy="true" className="h-16" />
      ) : null}
      <CollectionBookmarkToast itemId={null} />
    </div>
  );
}
