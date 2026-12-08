'use client';

/**
 * 유형 A 저장물의 썸네일 스택 — 뒤에 기울어진 카드 두 장, 앞에 썸네일 (시안 "Collection Case별 Card" A).
 * 가로형은 같은 이미지를 흐리게 깔고 원본 비율 그대로 가운데 둔다(A / Blur).
 * 정사각형 · 세로형은 가운데를 기준으로 자른다(A / Crop). 비율은 이미지를 불러온 뒤 원래 크기로 정한다.
 * 뒤 카드 색 · 기울기 · 흐림은 디자인 답변 값이다.
 * 주소가 없거나 쓸 수 없거나 불러오지 못하면 폴더 대체 그래픽이다(A / Image failed, IMPORT-05).
 * 썸네일은 원본 사이트 주소라 `ImageBox` 와 같이 `unoptimized` · `no-referrer` 로 브라우저가 바로 받는다.
 * 스택은 카드 바닥 아래로 이어져 카드(`overflow-hidden`)가 자른다.
 */
import Image from 'next/image';
import { useState } from 'react';

import { ItemFallbackArt } from '@/features/collection/components/ItemFallbackArt';
import { type ThumbnailFit, thumbnailFit } from '@/features/collection/utils';
import { cn } from '@/lib/cn';
import { isSafeUrl } from '@/lib/safe-url';

interface ShelfThumbnailProps {
  thumbnailUrl: string | null;
}

/** 썸네일 폭 — `next/image` 의 `sizes` */
const THUMBNAIL_SIZES = '92px';

const BACK_CARD_CLASS = 'absolute h-[96px] w-[72px] rounded-8';

export function ShelfThumbnail({ thumbnailUrl }: ShelfThumbnailProps) {
  // 불러온 이미지의 넣는 방법과 실패한 주소를 주소와 함께 기억한다 — 주소가 바뀌면 다시 정한다
  const [loaded, setLoaded] = useState<{
    src: string;
    fit: ThumbnailFit;
  } | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (
    thumbnailUrl === null ||
    thumbnailUrl === failedSrc ||
    !isSafeUrl(thumbnailUrl)
  ) {
    return <ItemFallbackArt />;
  }

  const fit =
    loaded !== null && loaded.src === thumbnailUrl ? loaded.fit : 'crop';

  return (
    // ⚠️ C-56 예외: Collection Case별 Card 스택 · 뒤 카드(72×96px) · 썸네일(92×116px) 자리
    // 뒤 카드 기울기는 시안 Rotation 뒤 카드 1 10° · 뒤 카드 2 -10° — Figma 는 반시계가 + 라 CSS 에서 부호가 반대다
    // 스택 폭 150px 은 기울어진 뒤 카드 두 장이 차지하는 폭이다. 칸 폭이 시안(168px)보다 좁아
    // 칸 가운데에 두어 좌우 여백을 맞춘다 — 칸 안쪽 여백보다 넓으면 양쪽 여백으로 고르게 넘친다
    <div
      aria-hidden="true"
      className="relative mt-auto h-[116px] w-[150px] shrink-0 self-center"
    >
      <span
        className={cn(
          BACK_CARD_CLASS,
          'top-[32px] left-8 -rotate-10 bg-gray-150',
        )}
      />
      <span
        className={cn(
          BACK_CARD_CLASS,
          'top-[24px] left-[70px] rotate-10 bg-gray-200',
        )}
      />
      <div className="absolute top-12 left-20 h-[116px] w-[92px] overflow-hidden rounded-8 border-2 border-border bg-fill-tonal">
        {fit === 'blur' ? (
          <div className="absolute -inset-12">
            <Image
              src={thumbnailUrl}
              alt=""
              sizes={THUMBNAIL_SIZES}
              fill
              unoptimized
              referrerPolicy="no-referrer"
              // ⚠️ C-56 예외: 시안 Layer Blur 25px — Figma 흐림 값의 절반이 CSS blur 반경이다(12.5px)
              className="object-cover blur-[12.5px]"
            />
          </div>
        ) : null}
        <Image
          src={thumbnailUrl}
          alt=""
          sizes={THUMBNAIL_SIZES}
          fill
          unoptimized
          referrerPolicy="no-referrer"
          onLoad={(event) =>
            setLoaded({
              src: thumbnailUrl,
              fit: thumbnailFit(
                event.currentTarget.naturalWidth,
                event.currentTarget.naturalHeight,
              ),
            })
          }
          onError={() => setFailedSrc(thumbnailUrl)}
          className={fit === 'blur' ? 'object-contain' : 'object-cover'}
        />
      </div>
    </div>
  );
}
