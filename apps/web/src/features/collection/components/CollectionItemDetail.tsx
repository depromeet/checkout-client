'use client';

import { useEffect, useState } from 'react';

import { useMutationState, useSuspenseQuery } from '@tanstack/react-query';

import {
  bookmarkMutationKey,
  collectionQueries,
  deleteMutationKey,
  useOpenCollectionOriginal,
  useRecordItemView,
} from '@/features/collection/collection-queries';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';
import { CollectionBookmarkToast } from '@/features/collection/components/CollectionBookmarkToast';
import { CollectionItemDeleteMenu } from '@/features/collection/components/CollectionItemDeleteMenu';
import { CollectionItemDetailContent } from '@/features/collection/components/CollectionItemDetailContent';
import { CollectionItemDetailMedia } from '@/features/collection/components/CollectionItemDetailMedia';
import { CollectionItemEmbed } from '@/features/collection/components/CollectionItemEmbed';
import { CollectionMissingItem } from '@/features/collection/components/CollectionMissingItem';
import {
  type CollectionItemNavigation,
  embedTarget,
} from '@/features/collection/utils';
import { ApiError } from '@/lib/api/api-error';

interface CollectionItemDetailProps {
  itemId: number;
  navigation: CollectionItemNavigation;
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
  const deleteError = useMutationState({
    filters: { mutationKey: deleteMutationKey(itemId), exact: true },
    select: ({ state }) => state.error,
  }).at(-1);
  const isMissing = [
    detail.error,
    original.error,
    bookmarkError,
    deleteError,
  ].some(isMissingItem);
  // 인스타그램 · X 게시물은 이미지 자리에 임베드한다. 불러오지 못하면 기본 이미지 자리와 안내 상자의 실패 줄 (IMPORT-05)
  const embed = embedTarget(detail.data.originalUrl);
  const [embedFailed, setEmbedFailed] = useState(false);
  const showsEmbed = embed !== null && !embedFailed;

  useEffect(() => {
    if (isMissing) return;

    // ⚠️ C-18 예외: S-11 조회 기록은 "표시될 때 한 번"이라 옮길 핸들러가 없어 타이머로 보낸다.
    // Strict Mode 의 첫 효과는 보내기 전에 정리된다
    const task = window.setTimeout(() => recordView(entryPath), 0);
    return () => window.clearTimeout(task);
  }, [entryPath, isMissing, recordView]);

  return isMissing ? (
    <CollectionMissingItem itemId={itemId} backHref={backHref} />
  ) : (
    <>
      <div className="absolute top-8 right-8 flex">
        <CollectionBookmarkButton
          itemId={itemId}
          bookmarked={detail.data.bookmarked}
          placement="header"
        />
        <CollectionItemDeleteMenu itemId={itemId} backHref={backHref} />
      </div>
      <CollectionItemDetailContent
        item={detail.data}
        media={
          showsEmbed ? (
            <CollectionItemEmbed
              kind={embed.kind}
              source={embed.source}
              onFail={() => setEmbedFailed(true)}
            />
          ) : (
            <CollectionItemDetailMedia
              thumbnailUrl={detail.data.thumbnailUrl}
            />
          )
        }
        embedFailed={embedFailed}
        openingOriginal={original.isPending}
        onOpenOriginal={() => original.mutate()}
      />
      <CollectionBookmarkToast itemId={itemId} />
    </>
  );
}
