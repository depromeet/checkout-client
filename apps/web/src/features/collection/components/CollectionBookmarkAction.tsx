'use client';

import { useToggleBookmark } from '@/features/collection/collection-queries';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';

interface CollectionBookmarkActionProps {
  itemId: number;
  bookmarked: boolean;
}

export function CollectionBookmarkAction({
  itemId,
  bookmarked,
}: CollectionBookmarkActionProps) {
  const { mutate } = useToggleBookmark(itemId);
  return <CollectionBookmarkButton bookmarked={bookmarked} onToggle={mutate} />;
}
