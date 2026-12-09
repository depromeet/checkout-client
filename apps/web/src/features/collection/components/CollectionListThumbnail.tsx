'use client';

import Image from 'next/image';
import { useState } from 'react';

import folderArt from '@/assets/collection/card-total.svg';
import { ImageIcon } from '@/components/icons/ImageIcon';
import type { ItemCardType } from '@/features/collection/api/collection-item.schema';
import { cn } from '@/lib/cn';
import { isSafeUrl } from '@/lib/safe-url';

interface CollectionListThumbnailProps {
  cardType: ItemCardType;
  thumbnailUrl: string | null;
}

/** A의 실패는 이미지 아이콘, B · C는 폴더로 표시한다. */
export function CollectionListThumbnail({
  cardType,
  thumbnailUrl,
}: CollectionListThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasThumbnail = cardType === 'A';
  const showsImage =
    hasThumbnail &&
    thumbnailUrl !== null &&
    thumbnailUrl !== failedSrc &&
    isSafeUrl(thumbnailUrl);

  return (
    // ⚠️ C-56 예외: Figma 목록 콘텐츠 카드의 정사각 썸네일(66px).
    <span
      aria-hidden="true"
      data-image-placeholder={hasThumbnail && !showsImage ? '' : undefined}
      // 바탕: A 는 시안 Image Box 의 gray/100, B · C 폴더는 시안 그림이 보이는 gray/50
      className={cn(
        'relative flex size-[66px] shrink-0 items-center justify-center overflow-hidden rounded-12',
        hasThumbnail ? 'bg-gray-100' : 'bg-gray-50',
      )}
    >
      {showsImage ? (
        <Image
          src={thumbnailUrl}
          alt=""
          fill
          sizes="66px"
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(thumbnailUrl)}
          className="object-cover"
        />
      ) : hasThumbnail ? (
        <ImageIcon className="size-dimension-24 text-gray-400" />
      ) : (
        <Image
          src={folderArt}
          alt=""
          width={53}
          height={51}
          className="size-dimension-36 -scale-x-100 object-contain"
        />
      )}
    </span>
  );
}
