'use client';

/**
 * 정리 상태 목록 하나(전체 · 미분류)를 서버에서 받아 `ImportListContent` 에 넘긴다.
 * 최근 저장순 카드를 쌓고, 끝에 닿으면 다음 쪽을 받는다(스펙 I-2). 바뀐 카드는 5초 확인(I-5)이 캐시를 고쳐 그대로 보인다.
 * 처음 받는 중이면 로딩 표시, 받지 못하면 `ImportLoadError`. 다음 쪽을 받지 못하면 목록 아래에 같은 안내를 둔다.
 */
import { useEffect, useRef } from 'react';

import type { ImportFilter } from '@/features/import/api/get-import-items.schema';
import { ImportListContent } from '@/features/import/components/ImportListContent';
import { ImportLoadError } from '@/features/import/components/ImportLoadError';
import { LoadingIndicator } from '@/features/import/components/LoadingIndicator';
import { useImportItems, useRetryItem } from '@/features/import/import-queries';

interface ImportListProps {
  filter: ImportFilter;
}

export function ImportList({ filter }: ImportListProps) {
  const items = useImportItems(filter);
  const retryItem = useRetryItem();
  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = items;
  const endRef = useRef<HTMLDivElement>(null);

  // 목록 끝이 화면에 들어오면 다음 쪽을 받는다 — 화면 스크롤(브라우저 API)과 맞추는 일이라 효과에서 한다(C-18).
  // 다음 쪽을 받지 못했으면 저절로 다시 부르지 않고 [다시 불러오기]를 기다린다
  useEffect(() => {
    const end = endRef.current;
    if (end === null || !hasNextPage || isFetchNextPageError) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry !== undefined && entry.isIntersecting && !isFetchingNextPage)
        void fetchNextPage({ cancelRefetch: false });
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

  if (items.data === undefined) {
    if (items.isError)
      return <ImportLoadError onRetry={() => void items.refetch()} />;
    return <Loading />;
  }

  return (
    <>
      <ImportListContent
        filter={filter}
        cards={items.data.pages.flatMap((page) => page.items)}
        // 지금 시각 대신 목록을 받은 시각으로 센다 — 5초 확인이 캐시를 고칠 때마다 함께 바뀐다.
        // 그리는 중에 지금 시각을 읽으면 미리 그리기가 막힌다(Next cacheComponents)
        now={items.dataUpdatedAt}
        hasMore={hasNextPage}
        onRetry={(itemId) => retryItem.mutate(itemId)}
      />
      <div ref={endRef} aria-hidden="true" />
      {isFetchNextPageError && (
        <ImportLoadError
          onRetry={() => void fetchNextPage({ cancelRefetch: false })}
        />
      )}
      {isFetchingNextPage && <Loading />}
    </>
  );
}

function Loading() {
  return (
    <div role="status" className="flex justify-center py-16">
      <LoadingIndicator />
      <span className="sr-only">불러오는 중</span>
    </div>
  );
}
