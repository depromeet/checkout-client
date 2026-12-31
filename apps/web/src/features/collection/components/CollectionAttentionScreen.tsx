'use client';

/**
 * "확인이 필요한 정보" 화면의 틀 — 뒤로 가기와 두 묶음의 첫 쪽 받기 (PRD 4-1, 시안 5804:26956).
 * ⚠️ C-17 예외: 두 묶음을 경계에 맡기지 않고 여기서 받는다. 경계에 맡기면 실패한 동안 이 조회를 보는 곳이 없어,
 * 나갔다 들어오거나 다른 탭을 보고 와도 다시 받지 않고 실패 화면이 남는다(`CollectionItemsView` 와 같다).
 * ⚠️ 아직 경로에 붙이지 않았다. 서버 값이 올라오면 `/collection/attention` 에 붙인다(#455)
 */
import { useInfiniteQuery } from '@tanstack/react-query';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionAttention } from '@/features/collection/components/CollectionAttention';
import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import { isLoadFailure } from '@/features/collection/utils';
import { ROUTES } from '@/lib/routes';

export function CollectionAttentionScreen() {
  const retryList = useInfiniteQuery(collectionQueries.attention('RETRY'));
  const memoList = useInfiniteQuery(collectionQueries.attention('MEMO'));
  const lists = [retryList, memoList];
  const isFailed = lists.some(isLoadFailure);
  const isReady = lists.every(({ data }) => data !== undefined);

  const handleRetry = () => {
    for (const { refetch } of lists.filter(isLoadFailure)) void refetch();
  };

  return (
    <>
      <CollectionItemDetailHeader backHref={ROUTES.collection} />
      {isFailed && (
        <div className="flex flex-1 flex-col justify-center">
          <CollectionLoadError onRetry={handleRetry} />
        </div>
      )}
      {!isFailed && !isReady && <LoadingStatus />}
      {!isFailed && isReady && <CollectionAttention />}
    </>
  );
}
