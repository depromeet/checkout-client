'use client';

/**
 * 저장물 상세의 틀 — 뒤로 가기와 상세 받기 (INSIGHT-05).
 * ⚠️ C-17 위반: 상세를 경계에 맡기지 않고 여기서 받는다. 경계에 맡기면 실패한 동안 이 조회를 보는 곳이 없어,
 * 나갔다 들어오거나 다른 탭을 보고 와도 다시 받지 않고 실패 화면이 남는다. #484 에서 경계를 고치면 되돌린다(`CollectionItemsScreen` 과 같다).
 */
import { useQuery } from '@tanstack/react-query';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionItemDetail } from '@/features/collection/components/CollectionItemDetail';
import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import { CollectionMissingItem } from '@/features/collection/components/CollectionMissingItem';
import {
  type CollectionItemNavigation,
  isLoadFailure,
  isMissingItemError,
} from '@/features/collection/utils';

interface CollectionItemDetailScreenProps {
  itemId: number;
  navigation: CollectionItemNavigation;
}

export function CollectionItemDetailScreen({
  itemId,
  navigation,
}: CollectionItemDetailScreenProps) {
  const detail = useQuery(collectionQueries.detail(itemId));
  // 보고 있는 동안 지워져도 여기서 안다 — 다시 받은 결과가 404 다
  const isMissing = isMissingItemError(detail.error);
  const isFailed = !isMissing && isLoadFailure(detail);

  return (
    <div className="relative flex flex-1 flex-col">
      <CollectionItemDetailHeader backHref={navigation.backHref} />
      {isMissing && (
        <CollectionMissingItem
          itemId={itemId}
          backHref={navigation.backHref}
          reason="not-found"
        />
      )}
      {isFailed && (
        <div className="flex flex-1 flex-col justify-center">
          <CollectionLoadError onRetry={() => void detail.refetch()} />
        </div>
      )}
      {/* 앱 안에서 눌러 들어오면 상세 조회만 기다린다 — 그동안 로딩을 보인다(#180) */}
      {!isMissing && !isFailed && detail.data === undefined && (
        <LoadingStatus />
      )}
      {!isMissing && detail.data !== undefined && (
        <CollectionItemDetail item={detail.data} navigation={navigation} />
      )}
    </div>
  );
}
