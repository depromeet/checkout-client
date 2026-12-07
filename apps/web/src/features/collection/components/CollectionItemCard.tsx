import { Badge } from '@/components/badge/Badge';
import type { ItemCard } from '@/features/collection/api/collection-item.schema';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';
import { ItemThumbnail } from '@/features/collection/components/ItemThumbnail';
import { savedAgoLabel } from '@/features/collection/utils';

interface CollectionItemCardProps {
  item: ItemCard;
  now: Date;
}

export function CollectionItemCard({ item, now }: CollectionItemCardProps) {
  const linkOnly = item.cardType === 'C';
  const title = linkOnly ? item.platformName : item.title;
  const thumbnailUrl = item.cardType === 'A' ? item.thumbnailUrl : null;

  return (
    <div className="flex items-center gap-4 border-b border-border">
      <div className="flex min-w-0 flex-1 items-center gap-12 py-14">
        <ItemThumbnail
          thumbnailUrl={thumbnailUrl}
          sizes="64px"
          className="size-dimension-64 shrink-0 rounded-image-radius"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-4">
          {title ? (
            <span className="line-clamp-2 typo-body-2-normal-bold wrap-anywhere text-text-strong">
              {title}
            </span>
          ) : null}
          {linkOnly && item.memo ? (
            <span className="truncate typo-label-1-normal-regular text-text-neutral">
              {item.memo}
            </span>
          ) : null}
          <span className="flex flex-wrap items-center gap-6 typo-label-2-regular text-text-neutral">
            {item.confirmed ? null : (
              <Badge variant="tonal" color="primary">
                미확인
              </Badge>
            )}
            {!linkOnly && item.platformName ? (
              <span className="truncate">{item.platformName}</span>
            ) : null}
            <time dateTime={item.savedAt}>
              {savedAgoLabel(item.savedAt, now)}
            </time>
          </span>
        </span>
      </div>
      <CollectionBookmarkButton
        itemId={item.itemId}
        bookmarked={item.bookmarked}
      />
    </div>
  );
}
