import { IconButton } from '@/components/icon-button/IconButton';
import { BookmarkSimpleIcon } from '@/components/icons/BookmarkSimpleIcon';
import type { IconProps } from '@/components/icons/SvgIcon';

interface CollectionBookmarkButtonProps {
  bookmarked: boolean;
  onToggle: (bookmarked: boolean) => void;
}

const filledBookmark = (props: IconProps) => (
  <BookmarkSimpleIcon {...props} fill />
);

export function CollectionBookmarkButton({
  bookmarked,
  onToggle,
}: CollectionBookmarkButtonProps) {
  return (
    <IconButton
      icon={bookmarked ? filledBookmark : BookmarkSimpleIcon}
      size="medium"
      variant="ghost"
      aria-label="북마크"
      aria-pressed={bookmarked}
      onClick={() => onToggle(!bookmarked)}
    />
  );
}
