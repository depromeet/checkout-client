import { CollectionListPagination } from '@/features/collection/components/CollectionListPagination';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';

interface NextPageLoaderProps {
  /** `useSuspenseInfiniteQuery` 가 준 것 — 다음 쪽을 받는 데 쓰는 값만 */
  query: {
    hasNextPage: boolean;
    isFetching: boolean;
    isFetchingNextPage: boolean;
    isFetchNextPageError: boolean;
    fetchNextPage: (options: { cancelRefetch: boolean }) => Promise<unknown>;
  };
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
