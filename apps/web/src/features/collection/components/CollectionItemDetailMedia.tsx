'use client';

import Image from 'next/image';
import { useState } from 'react';

import itemFallback from '@/assets/collection/item-fallback.svg';
import { isSafeUrl } from '@/lib/safe-url';

interface CollectionItemDetailMediaProps {
  thumbnailUrl: string | null;
}

/**
 * 상세의 미디어 슬롯 기본값. 가져오기에서 임베드를 연결할 때 이 슬롯을 사용한다.
 * 썸네일이 없거나 쓸 수 없는 주소이거나 불러오지 못하면 시안의 폴더 대체 그래픽을 바닥에 붙여 보인다 (IMPORT-05).
 * 썸네일은 원본 사이트 주소라 `ImageBox` 처럼 `unoptimized` · `no-referrer` 로 바로 불러온다.
 */
export function CollectionItemDetailMedia({
  thumbnailUrl,
}: CollectionItemDetailMediaProps) {
  // 불러오지 못한 주소를 기억한다 — 주소가 바뀌면 다시 시도한다
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showsImage =
    thumbnailUrl !== null &&
    thumbnailUrl !== failedSrc &&
    isSafeUrl(thumbnailUrl);

  return (
    // ⚠️ C-56 예외: 시안 콘텐츠 상세 미디어 높이(192px) · 대체 그래픽 크기(206×180)
    <div className="relative flex h-[192px] w-full items-end justify-center overflow-hidden rounded-image-radius bg-gray-0">
      {showsImage ? (
        <Image
          src={thumbnailUrl}
          alt=""
          fill
          sizes="(max-width: 448px) calc(100vw - 40px), 408px"
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(thumbnailUrl)}
          className="object-cover"
        />
      ) : (
        <Image
          src={itemFallback}
          alt=""
          width={206}
          height={180}
          className="max-w-none shrink-0"
        />
      )}
    </div>
  );
}
