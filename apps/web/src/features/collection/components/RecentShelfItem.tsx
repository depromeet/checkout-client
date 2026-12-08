import type { ItemCard } from '@/features/collection/api/collection-item.schema';
import { ItemFallbackArt } from '@/features/collection/components/ItemFallbackArt';
import { ShelfThumbnail } from '@/features/collection/components/ShelfThumbnail';

interface RecentShelfItemProps {
  item: ItemCard;
  className: string;
}

/**
 * 진열 칸의 저장물 (시안 "Collection Case별 Card").
 * A 제목 + 썸네일 스택 · B 제목 + 폴더 · C 메모 + 폴더. 긴 제목은 한 줄로 두고 오른쪽을 흐린다.
 * ⚠️ 메모 없는 C 의 제목 줄("{플랫폼}에서 담은 링크")은 시안에서 제안 · 미정이라 비워 둔다
 */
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
      {item.cardType === 'A' ? (
        <ShelfThumbnail thumbnailUrl={item.thumbnailUrl} />
      ) : (
        <ItemFallbackArt />
      )}
    </div>
  );
}
