'use client';

import Image from 'next/image';
import { useState } from 'react';

import folderArt from '@/assets/collection/card-total.svg';
import { isSafeUrl } from '@/lib/safe-url';

interface CollectionListThumbnailProps {
  thumbnailUrl: string | null;
}

/** 목록의 정사각 썸네일. B · C · 이미지 실패는 폴더로 표시한다 (IMPORT-05). */
export function CollectionListThumbnail({
  thumbnailUrl,
}: CollectionListThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showsImage =
    thumbnailUrl !== null &&
    thumbnailUrl !== failedSrc &&
    isSafeUrl(thumbnailUrl);

  return (
    <span
      aria-hidden="true"
      className="relative flex size-dimension-64 shrink-0 items-center justify-center overflow-hidden rounded-image-radius bg-fill-pressed"
    >
      {showsImage ? (
        <Image
          src={thumbnailUrl}
          alt=""
          fill
          sizes="64px"
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(thumbnailUrl)}
          className="object-cover"
        />
      ) : (
        <Image
          src={folderArt}
          alt=""
          width={53}
          height={51}
          className="size-dimension-36 object-contain"
        />
      )}
    </span>
  );
}
