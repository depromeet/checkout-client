import { CategoryArt } from '@/features/collection/components/CategoryArt';
import type { ListCard } from '@/lib/api/get-items.schema';

interface CollectionListCardThumbnailProps {
  item: Pick<ListCard, 'thumbnailUrl' | 'category' | 'confirmed'>;
  /** 정리 중에는 카테고리가 없어 회색 빈칸으로 둔다 (IMPORT-05) */
  isReady: boolean;
}

/** 목록 카드의 정사각 그림과 미확인 점 (시안 5804:27954 · 6037:26939). 썸네일은 가운데를 기준으로 잘라 채운다 */
export function CollectionListCardThumbnail({
  item,
  isReady,
}: CollectionListCardThumbnailProps) {
  return (
    <span className="relative shrink-0">
      <span
        aria-hidden="true"
        className="relative block size-dimension-56 overflow-hidden rounded-12 bg-gray-50"
      >
        {isReady && (
          <CategoryArt
            thumbnailUrl={item.thumbnailUrl}
            // 카테고리가 아직 없는 저장물(서버가 미분류를 기타로 합치기 전)은 기타 그림을 쓴다
            categoryCode={item.category === null ? 'ETC' : item.category.code}
            ratio="1:1"
            sizes="56px"
          />
        )}
      </span>
      {isReady && !item.confirmed && (
        <span className="absolute top-0 right-0 size-8 rounded-full bg-primary-500 outline-2 outline-white">
          <span className="sr-only">미확인</span>
        </span>
      )}
    </span>
  );
}
