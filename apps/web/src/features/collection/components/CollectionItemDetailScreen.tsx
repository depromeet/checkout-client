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
  detailPollInterval,
  isLoadFailure,
  isMissingItemError,
} from '@/features/collection/utils';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';

interface CollectionItemDetailScreenProps {
  itemId: number;
  navigation: CollectionItemNavigation;
}

export function CollectionItemDetailScreen({
  itemId,
  navigation,
}: CollectionItemDetailScreenProps) {
  // 내 정보는 화면 입구(MemberGate)가 받아 둔다. 받기 전이면 철회가 아닌 것으로 본다.
  // 이 틀은 서버도 그린다 — 여기서 기다리면 서버가 로그인 없이 내 정보를 물어 401 을 받는다(#537)
  const { data: me } = useQuery({ ...memberQueries.me(), enabled: false });
  const consentWithdrawn = me !== undefined && isAiConsentWithdrawn(me);
  const detail = useQuery({
    ...collectionQueries.detail(itemId),
    // 정리 전 · 정리 중 · 분류 중 · 다시 정리 중이면 끝날 때까지 다시 받는다 (spec 6절 저장물 상세 5 · 6, 정리 전 · 정리 중은 #269)
    refetchInterval: ({ state }) =>
      state.data === undefined
        ? false
        : detailPollInterval(
            state.data,
            consentWithdrawn,
            state.dataUpdatedAt,
            Date.now(),
          ),
  });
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
