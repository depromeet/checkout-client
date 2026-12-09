'use client';

import { IconButton } from '@/components/icon-button/IconButton';
import { BookmarkSimpleIcon } from '@/components/icons/BookmarkSimpleIcon';
import type { IconProps } from '@/components/icons/SvgIcon';
import { useToggleBookmark } from '@/features/collection/collection-queries';
import { cn } from '@/lib/cn';

interface CollectionBookmarkButtonProps {
  itemId: number;
  bookmarked: boolean;
}

const filledBookmark = (props: IconProps) => (
  <BookmarkSimpleIcon
    {...props}
    className={cn(props.className, 'text-text-strong')}
    fill
  />
);

// ⚠️ C-43 예외: 미선택 북마크 윤곽은 목록 시안의 Gray 200을 따른다.
const outlineBookmark = (props: IconProps) => (
  <BookmarkSimpleIcon
    {...props}
    className={cn(props.className, 'text-gray-200')}
  />
);

export function CollectionBookmarkButton({
  itemId,
  bookmarked,
}: CollectionBookmarkButtonProps) {
  const { mutate } = useToggleBookmark(itemId);

  return (
    <IconButton
      icon={bookmarked ? filledBookmark : outlineBookmark}
      size="medium"
      variant="ghost"
      className="-mr-8"
      aria-label="북마크"
      aria-pressed={bookmarked}
      onClick={() => mutate(!bookmarked)}
    />
  );
}
