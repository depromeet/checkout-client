import Link from 'next/link';

import type { ItemCard } from '@/features/collection/api/collection-item.schema';
import { ItemThumbnail } from '@/features/collection/components/ItemThumbnail';
import { cn } from '@/lib/cn';
import { collectionItemRoute } from '@/lib/routes';

interface RecentShelfItemProps {
  item: ItemCard;
  className: string;
}

export function RecentShelfItem({ item, className }: RecentShelfItemProps) {
  const memo = item.memo === null ? null : `“${item.memo}”`;
  const title = item.cardType === 'C' ? memo : item.title;

  return (
    <Link
      href={collectionItemRoute(item.itemId)}
      aria-label={title || item.platformName ? undefined : '저장물 상세'}
      className={cn(
        className,
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong',
      )}
    >
      {item.platformName === null ? null : (
        <span className="flex h-dimension-18 w-fit items-center rounded-4 bg-fill-tonal px-6 typo-caption-2-medium text-text-neutral">
          {item.platformName}
        </span>
      )}
      {title === null ? null : (
        <span className="relative block overflow-hidden typo-label-2-bold whitespace-nowrap text-text-strong">
          {title}
          <span
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-dimension-28 bg-linear-to-r from-bg/0 to-bg"
          />
        </span>
      )}
      {/* C-56. 진열용 썸네일 92×116과 대체 그래픽 높이 96은 시안 치수를 쓴다. */}
      {item.cardType === 'A' ? (
        <ItemThumbnail
          thumbnailUrl={item.thumbnailUrl}
          sizes="92px"
          className="mx-auto mt-auto h-[116px] w-[92px] rounded-t-8 border-2 border-border"
        />
      ) : (
        <span
          aria-hidden="true"
          className="mx-auto mt-auto h-[96px] w-full rounded-t-8 bg-fill-tonal"
        />
      )}
    </Link>
  );
}
