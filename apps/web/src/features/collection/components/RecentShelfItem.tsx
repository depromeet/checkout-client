import Link from 'next/link';

import type { ItemCard } from '@/features/collection/api/collection-item.schema';
import { ItemFallbackArt } from '@/features/collection/components/ItemFallbackArt';
import { ShelfThumbnail } from '@/features/collection/components/ShelfThumbnail';
import { shelfItemTitle } from '@/features/collection/utils';
import { cn } from '@/lib/cn';
import { collectionItemRoute } from '@/lib/routes';

interface RecentShelfItemProps {
  item: ItemCard;
  className: string;
}

/**
 * 진열 칸의 저장물 (시안 "Collection Case별 Card").
 * A 제목 + 썸네일 스택 · B 제목 + 폴더 · C 메모 + 폴더. 긴 제목은 한 줄로 두고 오른쪽을 흐린다.
 * 메모 없는 C 의 기본 문구는 저장물 값이 아니라 흐린 글자색이다(시안 C / 메모가 없을 때).
 */
export function RecentShelfItem({ item, className }: RecentShelfItemProps) {
  const title = shelfItemTitle(item);

  return (
    <Link
      href={collectionItemRoute(item.itemId, 'dashboard')}
      aria-label={title || item.platformName ? undefined : '저장물 상세'}
      className={cn(
        className,
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong',
      )}
    >
      {item.platformName === null ? null : (
        <span className="flex h-dimension-18 w-fit items-center rounded-4 bg-gray-100 px-6 typo-caption-2-medium text-gray-500">
          {item.platformName}
        </span>
      )}
      {title === null ? null : (
        <span
          className={cn(
            'relative block overflow-hidden typo-label-2-bold whitespace-nowrap',
            titleColor(item, title.isPlaceholder),
          )}
        >
          {title.text}
          <span
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-dimension-28 bg-linear-to-r from-white/0 to-white"
          />
        </span>
      )}
      {item.cardType === 'A' ? (
        <ShelfThumbnail thumbnailUrl={item.thumbnailUrl} />
      ) : (
        <ItemFallbackArt />
      )}
    </Link>
  );
}

/**
 * 제목 줄 글자색 (시안 Collection Case별 Card) — A · B 제목은 진하게, C 메모는 한 단계 연하게,
 * 메모 없는 C 의 기본 문구는 흐리게
 */
function titleColor(item: ItemCard, isPlaceholder: boolean) {
  if (isPlaceholder) return 'text-gray-500';
  return item.cardType === 'C' ? 'text-gray-700' : 'text-gray-900';
}
