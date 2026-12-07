import type { ItemCard } from '@/features/collection/api/collection-item.schema';
import { ItemThumbnail } from '@/features/collection/components/ItemThumbnail';

interface RecentShelfItemProps {
  item: ItemCard;
  className: string;
}

export function RecentShelfItem({ item, className }: RecentShelfItemProps) {
  const memo = item.memo === null ? null : `“${item.memo}”`;
  const title = item.cardType === 'C' ? memo : item.title;

  return (
    <div className={className}>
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
      {/* ⚠️ C-56 예외: 진열대 / G안 한 줄 · 흘려쓰기 썸네일(92×116px) */}
      {/* ⚠️ C-56 예외: 진열대 / G안 한 줄 · 흘려쓰기 대체 그래픽 높이(96px) */}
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
    </div>
  );
}
