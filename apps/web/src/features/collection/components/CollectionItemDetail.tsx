'use client';

import { useEffect } from 'react';

import { useMutationState, useSuspenseQuery } from '@tanstack/react-query';

import {
  bookmarkMutationKey,
  collectionQueries,
  useOpenCollectionOriginal,
  useRecordItemView,
} from '@/features/collection/collection-queries';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';
import { CollectionBookmarkToast } from '@/features/collection/components/CollectionBookmarkToast';
import { CollectionItemDetailContent } from '@/features/collection/components/CollectionItemDetailContent';
import { CollectionItemDetailMedia } from '@/features/collection/components/CollectionItemDetailMedia';
import { CollectionMissingItem } from '@/features/collection/components/CollectionMissingItem';
import { ApiError } from '@/lib/api/api-error';
import type { collectionItemNavigation } from '@/lib/routes';

interface CollectionItemDetailProps {
  itemId: number;
  navigation: ReturnType<typeof collectionItemNavigation>;
}

function isMissingItem(error: unknown) {
  return error instanceof ApiError && error.status === 404;
}

export function CollectionItemDetail({
  itemId,
  navigation: { backHref, entryPath },
}: CollectionItemDetailProps) {
  const detail = useSuspenseQuery(collectionQueries.detail(itemId));
  const { mutate: recordView } = useRecordItemView(itemId);
  const original = useOpenCollectionOriginal(itemId);
  const bookmarkError = useMutationState({
    filters: { mutationKey: bookmarkMutationKey(itemId), exact: true },
    select: ({ state }) => state.error,
  }).at(-1);
  const isMissing = [detail.error, original.error, bookmarkError].some(
    isMissingItem,
  );

  useEffect(() => {
    if (isMissing) return;

    // 화면이 표시될 때만 기록한다. Strict Mode의 첫 effect는 전송 전에 정리된다.
    const task = window.setTimeout(() => recordView(entryPath), 0);
    return () => window.clearTimeout(task);
  }, [entryPath, isMissing, recordView]);

  return isMissing ? (
    <CollectionMissingItem itemId={itemId} backHref={backHref} />
  ) : (
    <>
      <div className="absolute top-8 right-12">
        <CollectionBookmarkButton
          itemId={itemId}
          bookmarked={detail.data.bookmarked}
          placement="header"
        />
      </div>
      <CollectionItemDetailContent
        item={detail.data}
        media={
          <CollectionItemDetailMedia thumbnailUrl={detail.data.thumbnailUrl} />
        }
        openingOriginal={original.isPending}
        onOpenOriginal={() => original.mutate()}
      />
      <CollectionBookmarkToast itemId={itemId} />
    </>
  );
}
