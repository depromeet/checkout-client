'use client';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { CollectionItemDetail } from '@/features/collection/components/CollectionItemDetail';
import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import { CollectionMissingItem } from '@/features/collection/components/CollectionMissingItem';
import { CollectionQueryBoundary } from '@/features/collection/components/CollectionQueryBoundary';
import type { CollectionItemNavigation } from '@/features/collection/utils';

interface CollectionItemDetailScreenProps {
  itemId: number;
  navigation: CollectionItemNavigation;
}

export function CollectionItemDetailScreen({
  itemId,
  navigation,
}: CollectionItemDetailScreenProps) {
  return (
    <div className="relative flex flex-1 flex-col">
      <CollectionItemDetailHeader backHref={navigation.backHref} />
      {/* 앱 안에서 눌러 들어오면 상세 조회만 기다린다 — 그동안 로딩을 보인다(#180) */}
      <CollectionQueryBoundary
        fallback={<LoadingStatus />}
        renderError={({ error, retry }) =>
          error.status === 404 ? (
            <CollectionMissingItem
              itemId={itemId}
              backHref={navigation.backHref}
              reason="not-found"
            />
          ) : (
            <CollectionLoadError onRetry={retry} />
          )
        }
      >
        <CollectionItemDetail itemId={itemId} navigation={navigation} />
      </CollectionQueryBoundary>
    </div>
  );
}
