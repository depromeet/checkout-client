'use client';

import { useId } from 'react';

import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import type { ItemFilter } from '@/features/collection/api/get-items.schema';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionBookmarkAction } from '@/features/collection/components/CollectionBookmarkAction';
import { CollectionBookmarkToast } from '@/features/collection/components/CollectionBookmarkToast';
import { CollectionItemCard } from '@/features/collection/components/CollectionItemCard';
import { CollectionListEmpty } from '@/features/collection/components/CollectionListEmpty';
import { COLLECTION_LIST_COPY } from '@/features/collection/components/CollectionListHeader';
import { CollectionListPagination } from '@/features/collection/components/CollectionListPagination';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';

interface CollectionListProps {
  filter: ItemFilter;
}

export function CollectionList({ filter }: CollectionListProps) {
  const query = useSuspenseInfiniteQuery(collectionQueries.list(filter));
  const titleId = useId();
  const { title, summary } = COLLECTION_LIST_COPY[filter];
  const count = query.data.pages[0].count;
  const items = query.data.pages.flatMap((page) => page.items);
  const now = new Date(query.dataUpdatedAt);
  const isEmpty = items.length === 0 && !query.hasNextPage;

  const handleLoadMore = () => {
    void query.fetchNextPage({ cancelRefetch: false });
  };

  return (
    <div className="px-20 pt-16 pb-24">
      <div className="rounded-12 bg-fill-pressed p-20">
        <p className="typo-label-2-regular text-text-neutral">{summary}</p>
        {count === null ? null : (
          <p className="pt-2 typo-title-1-bold text-text-strong">{count}개</p>
        )}
      </div>
      {isEmpty ? (
        <CollectionListEmpty filter={filter} />
      ) : (
        <section aria-labelledby={titleId} className="pt-32">
          <div className="flex items-center justify-between gap-12">
            <h2
              id={titleId}
              className="typo-label-1-normal-bold text-text-strong"
            >
              {count === null ? title : `${title} ${count}개`}
            </h2>
            <span className="typo-label-2-regular text-text-neutral">
              최근 담은 순
            </span>
          </div>
          <ul>
            {items.map((item) => (
              <li key={item.itemId}>
                <CollectionItemCard
                  item={item}
                  now={now}
                  bookmarkAction={
                    <CollectionBookmarkAction
                      itemId={item.itemId}
                      bookmarked={item.bookmarked}
                    />
                  }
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
      <CollectionBookmarkToast />
    </div>
  );
}
