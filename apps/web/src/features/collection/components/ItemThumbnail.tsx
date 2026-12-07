import { ImageBox } from '@/components/image-box/ImageBox';

interface ItemThumbnailProps {
  thumbnailUrl: string | null;
  /** 이미지가 차지하는 화면 폭 — `next/image` 의 `sizes` */
  sizes: string;
  /** 자리와 크기 · 모서리 (C-60) */
  className?: string;
}

export function ItemThumbnail({
  thumbnailUrl,
  sizes,
  className,
}: ItemThumbnailProps) {
  // 썸네일 크기는 저장물 카드의 레이아웃에서 정한다.
  const image =
    thumbnailUrl === null
      ? { src: null }
      : { src: thumbnailUrl, alt: '', sizes };

  return <ImageBox {...image} className={className} />;
}
