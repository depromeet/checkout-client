'use client';

import { CollectionItemDetail } from '@/features/collection/components/CollectionItemDetail';
import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import { CollectionMissingItem } from '@/features/collection/components/CollectionMissingItem';
import { CollectionQueryBoundary } from '@/features/collection/components/CollectionQueryBoundary';
import type { collectionItemNavigation } from '@/lib/routes';

interface CollectionItemDetailScreenProps {
  itemId: number;
  navigation: ReturnType<typeof collectionItemNavigation>;
}

export function CollectionItemDetailScreen({
  itemId,
  navigation,
}: CollectionItemDetailScreenProps) {
  return (
    <div className="relative flex flex-1 flex-col">
      <CollectionItemDetailHeader backHref={navigation.backHref} />
      <CollectionQueryBoundary
        renderError={({ error, retry }) =>
          error.status === 404 ? (
            <CollectionMissingItem
              itemId={itemId}
              backHref={navigation.backHref}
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
