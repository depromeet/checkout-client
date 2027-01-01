import type { UseInfiniteQueryResult } from '@tanstack/react-query';

import { CollectionListPagination } from '@/features/collection/components/CollectionListPagination';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';

/** 이어 불러오는 조회에서 다음 쪽을 받는 데 쓰는 값 */
export type NextPageQuery = Pick<
  UseInfiniteQueryResult,
  | 'hasNextPage'
  | 'isFetching'
  | 'isFetchingNextPage'
  | 'isFetchNextPageError'
  | 'fetchNextPage'
>;

interface NextPageLoaderProps {
  query: NextPageQuery;
}

/** 이어 불러오는 목록의 끝 — 보이면 다음 쪽을 받고, 받지 못하면 받은 목록은 두고 그 아래에 알린다 (PRD 4-3 예외) */
export function NextPageLoader({ query }: NextPageLoaderProps) {
  const handleLoadMore = () => {
    void query.fetchNextPage({ cancelRefetch: false });
  };

  return (
    <>
      {query.isFetchNextPageError && (
        <CollectionLoadError onRetry={handleLoadMore} />
      )}
      {query.hasNextPage &&
        !query.isFetching &&
        !query.isFetchNextPageError && (
          <CollectionListPagination onLoad={handleLoadMore} />
        )}
      {query.isFetchingNextPage && <div aria-busy="true" className="h-16" />}
    </>
  );
}
