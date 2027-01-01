'use client';

import type { ComponentType } from 'react';

import { IconButton } from '@/components/icon-button/IconButton';
import { BookmarkSimpleIcon } from '@/components/icons/BookmarkSimpleIcon';
import type { IconProps } from '@/components/icons/SvgIcon';
import { useToggleBookmark } from '@/features/collection/collection-queries';
import { cn } from '@/lib/cn';

/** `card` 목록 카드 오른쪽 · `header` 상세 위 막대 */
type BookmarkPlacement = 'card' | 'header';

interface CollectionBookmarkButtonProps {
  itemId: number;
  bookmarked: boolean;
  placement: BookmarkPlacement;
}

const filledBookmark = (props: IconProps) => (
  <BookmarkSimpleIcon
    {...props}
    className={cn(props.className, 'text-gray-900')}
    fill
  />
);

// 목록의 미선택 북마크 윤곽은 목록 시안의 Gray 200을 따른다. 상세 위 막대는 진하게(시안 콘텐츠 상세)
const outlineBookmark: Record<BookmarkPlacement, ComponentType<IconProps>> = {
  card: (props) => (
    <BookmarkSimpleIcon
      {...props}
      className={cn(props.className, 'text-gray-200')}
    />
  ),
  header: (props) => (
    <BookmarkSimpleIcon
      {...props}
      className={cn(props.className, 'text-gray-900')}
    />
  ),
};

// 목록 카드는 오른쪽 여백 안쪽으로 붙이고, 상세는 위 막대가 자리를 정한다
const PLACEMENT_CLASS: Record<BookmarkPlacement, string | undefined> = {
  card: '-mr-8',
  header: undefined,
};

export function CollectionBookmarkButton({
  itemId,
  bookmarked,
  placement,
}: CollectionBookmarkButtonProps) {
  const { mutate } = useToggleBookmark(itemId);

  return (
    <IconButton
      icon={bookmarked ? filledBookmark : outlineBookmark[placement]}
      // 상세 위 막대는 시안대로 아이콘 24
      size={placement === 'header' ? 'large' : 'medium'}
      variant="ghost"
      className={PLACEMENT_CLASS[placement]}
      aria-label="북마크"
      aria-pressed={bookmarked}
      onClick={() => mutate(!bookmarked)}
    />
  );
}
