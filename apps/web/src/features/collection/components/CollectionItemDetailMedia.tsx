import { ItemThumbnail } from '@/features/collection/components/ItemThumbnail';

interface CollectionItemDetailMediaProps {
  thumbnailUrl: string | null;
}

/** 상세의 미디어 슬롯 기본값. 가져오기에서 임베드를 연결할 때 이 슬롯을 사용한다. */
export function CollectionItemDetailMedia({
  thumbnailUrl,
}: CollectionItemDetailMediaProps) {
  return (
    <ItemThumbnail
      thumbnailUrl={thumbnailUrl}
      sizes="(max-width: 448px) calc(100vw - 40px), 408px"
      className="h-[200px] w-full rounded-image-radius"
    />
  );
}
