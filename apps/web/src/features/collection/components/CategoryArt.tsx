'use client';

/**
 * 카테고리 진열대 · 인사이트 · 목록 카드의 그림 한 장 — 저장물 썸네일, 없거나 불러오지 못하면 그 카테고리의 대체 이미지
 * (INSIGHT-03 · INSIGHT-07 · IMPORT-05).
 * 부모가 크기 · 모서리 · 테두리를 정하고 이 그림이 그 안을 채운다.
 * 썸네일은 원본 사이트 주소라 `ImageBox` 와 같이 `unoptimized` · `no-referrer` 로 브라우저가 바로 받는다.
 */
import Image from 'next/image';
import { useState } from 'react';

import {
  type CategoryFallbackRatio,
  categoryFallback,
} from '@/features/collection/category-fallback';
import { isSafeUrl } from '@/lib/safe-url';

interface CategoryArtProps {
  thumbnailUrl: string | null;
  categoryCode: string;
  /** 대체 이미지의 비율 — 놓이는 자리의 비율과 같다 */
  ratio: CategoryFallbackRatio;
  /** 화면에서 차지하는 폭 — `next/image` 의 `sizes` */
  sizes: string;
}

export function CategoryArt({
  thumbnailUrl,
  categoryCode,
  ratio,
  sizes,
}: CategoryArtProps) {
  // 불러오지 못한 주소를 기억한다 — 주소가 바뀌면 그 주소로 다시 시도한다
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (
    thumbnailUrl === null ||
    thumbnailUrl === failedSrc ||
    !isSafeUrl(thumbnailUrl)
  ) {
    return (
      <Image
        src={categoryFallback(categoryCode, ratio)}
        alt=""
        sizes={sizes}
        fill
        className="object-cover"
      />
    );
  }

  return (
    <Image
      src={thumbnailUrl}
      alt=""
      sizes={sizes}
      fill
      unoptimized
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(thumbnailUrl)}
      className="object-cover"
    />
  );
}
