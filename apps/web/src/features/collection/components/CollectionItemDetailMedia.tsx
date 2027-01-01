'use client';

import Image from 'next/image';
import { useState } from 'react';

import { cn } from '@/lib/cn';
import { isSafeUrl } from '@/lib/safe-url';

interface CollectionItemDetailMediaProps {
  thumbnailUrl: string | null;
  /** 이미지 저장물은 정사각 자리에 크게 보인다 */
  isImage: boolean;
}

const SIZES = '(max-width: 448px) calc(100vw - 40px), 408px';

/**
 * 상세의 썸네일 (IMPORT-05, 시안 5804:27617 · 이미지 5804:27707). 자르지 않고 가운데 두고, 남는 자리는 같은 그림을 흐리게 깐다.
 * 썸네일이 없거나 쓸 수 없는 주소이거나 불러오지 못하면 이미지 자리를 두지 않는다.
 * 썸네일은 원본 사이트 주소라 `ImageBox` 처럼 `unoptimized` · `no-referrer` 로 바로 불러온다.
 */
export function CollectionItemDetailMedia({
  thumbnailUrl,
  isImage,
}: CollectionItemDetailMediaProps) {
  // 불러오지 못한 주소를 기억한다 — 주소가 바뀌면 다시 시도한다
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (
    thumbnailUrl === null ||
    thumbnailUrl === failedSrc ||
    !isSafeUrl(thumbnailUrl)
  )
    return null;

  return (
    <div className="px-20 pt-8 pb-8">
      <div
        className={cn(
          'relative overflow-hidden rounded-12 bg-gray-100',
          // ⚠️ C-56 예외: 시안 썸네일 높이 200px
          isImage ? 'aspect-square' : 'h-[200px]',
        )}
      >
        {/* 흐린 가장자리가 안으로 들어오지 않게 바깥으로 넓혀 깐다 */}
        <div aria-hidden="true" className="absolute -inset-48">
          <Image
            src={thumbnailUrl}
            alt=""
            fill
            sizes={SIZES}
            unoptimized
            referrerPolicy="no-referrer"
            // ⚠️ C-56 예외: 시안 레이어 블러 33 은 CSS 로 절반인 16.5px 다 — 토큰이 없다
            className="object-cover blur-[16.5px]"
          />
        </div>
        <Image
          src={thumbnailUrl}
          alt=""
          fill
          sizes={SIZES}
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(thumbnailUrl)}
          className="object-contain"
        />
      </div>
    </div>
  );
}
