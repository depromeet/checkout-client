import Link from 'next/link';

import { Badge } from '@/components/badge/Badge';
import type { ItemCard } from '@/features/collection/api/collection-item.schema';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';
import { CollectionListThumbnail } from '@/features/collection/components/CollectionListThumbnail';
import { savedAgoLabel } from '@/features/collection/utils';
import { type CollectionItemSource, collectionItemRoute } from '@/lib/routes';

interface CollectionItemCardProps {
  item: ItemCard;
  source: CollectionItemSource;
  now: Date;
}

export function CollectionItemCard({
  item,
  source,
  now,
}: CollectionItemCardProps) {
  const linkOnly = item.cardType === 'C';
  const memo = linkOnly && item.memo !== null ? item.memo.trim() : null;
  const platformName = (item.platformName ?? '').trim();
  const fallbackTitle = platformName ? `${platformName}에서 담은 링크` : null;
  const title = linkOnly ? memo || fallbackTitle : item.title;
  const platformBadge = linkOnly && !memo ? null : item.platformName;
  return (
    <div className="flex items-center gap-4">
      <Link
        href={collectionItemRoute(item.itemId, source)}
        aria-label={title ? undefined : '저장물 상세'}
        className="flex min-w-0 flex-1 items-center gap-12 py-14 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-text-strong has-[[data-image-placeholder]]:py-12"
      >
        <CollectionListThumbnail
          cardType={item.cardType}
          thumbnailUrl={item.thumbnailUrl}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-6">
          {title ? (
            <span className="line-clamp-2 min-h-40 typo-label-1-normal-bold wrap-anywhere whitespace-pre-line text-gray-900">
              {title}
            </span>
          ) : null}
          <span className="flex flex-wrap items-center gap-4 typo-caption-2-medium text-gray-500">
            {item.confirmed ? null : (
              <Badge variant="tonal" color="primary">
                미확인
              </Badge>
            )}
            {platformBadge ? (
              <Badge variant="tonal" className="max-w-full">
                <span className="truncate">{platformBadge}</span>
              </Badge>
            ) : null}
            <time dateTime={item.savedAt}>
              {savedAgoLabel(item.savedAt, now)}
            </time>
          </span>
        </span>
      </Link>
      <CollectionBookmarkButton
        itemId={item.itemId}
        bookmarked={item.bookmarked}
        placement="card"
      />
    </div>
  );
}
