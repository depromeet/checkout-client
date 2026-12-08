'use client';

import { IconButton } from '@/components/icon-button/IconButton';
import { BookmarkSimpleIcon } from '@/components/icons/BookmarkSimpleIcon';
import type { IconProps } from '@/components/icons/SvgIcon';
import { useToggleBookmark } from '@/features/collection/collection-queries';

interface CollectionBookmarkButtonProps {
  itemId: number;
  bookmarked: boolean;
}

const filledBookmark = (props: IconProps) => (
  <BookmarkSimpleIcon {...props} fill />
);

export function CollectionBookmarkButton({
  itemId,
  bookmarked,
}: CollectionBookmarkButtonProps) {
  const { mutate } = useToggleBookmark(itemId);

  return (
    <IconButton
      icon={bookmarked ? filledBookmark : BookmarkSimpleIcon}
      size="medium"
      variant="ghost"
      aria-label="북마크"
      aria-pressed={bookmarked}
      onClick={() => mutate(!bookmarked)}
    />
  );
}
