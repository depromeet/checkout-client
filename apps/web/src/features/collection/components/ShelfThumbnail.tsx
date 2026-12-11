'use client';

/**
 * 유형 A 저장물의 썸네일 스택 — 뒤에 기울어진 카드 두 장, 앞에 썸네일 (시안 "Collection Case별 Card" A).
 * 가로형은 같은 이미지를 흐리게 깔고 원본 비율 그대로 가운데 둔다(A / Blur).
 * 정사각형 · 세로형은 가운데를 기준으로 자른다(A / Crop). 비율은 이미지를 불러온 뒤 원래 크기로 정한다.
 * 뒤 카드 색 · 기울기 · 흐림은 디자인 답변 값이다.
 * 주소가 없거나 쓸 수 없거나 불러오지 못하면 폴더 대체 그래픽이다(A / Image failed, IMPORT-05).
 * 썸네일은 원본 사이트 주소라 `ImageBox` 와 같이 `unoptimized` · `no-referrer` 로 브라우저가 바로 받는다.
 * 스택은 카드 바닥 아래로 이어져 카드(`overflow-hidden`)가 자른다.
 * 스택은 진열 칸 폭(`@container`)에 비례해 커진다 — 칸이 시안(159px)보다 넓어도 카드 안 비율이 같다(#223).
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

const BACK_CARD_CLASS =
  'absolute h-[73.85%] w-[54.96%] rounded-8 border-3 border-white shadow-normal-xsmall';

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
    // ⚠️ C-56 예외: 진열대 / G안 한 줄 · 흘려쓰기 저장물 1 / A(칸 159px)의 스택 131×130px · 뒤 카드 72×96px ·
    // 썸네일 92×116px(바깥 테두리 2px 를 더해 96×120px) 자리를 칸 폭 · 스택 크기에 대한 비율로 쓴다.
    // 썸네일 테두리는 gray-50 2px(디자인 답변 12/10 — G안 기준)
    // 위치 · 기울기는 시안 값이다 — 뒤 카드 1 (6.8, 19) 10° · 뒤 카드 2 (52.1, 23.5) -10° · 썸네일 (19, 12)px — 바깥 테두리를 더하면 (17, 10)px.
    // 뒤 카드는 기울이지 않은 상자의 왼쪽 위, Figma 는 반시계가 + 라 CSS 에서 부호가 반대다.
    // 스택은 카드 바닥보다 14px 아래까지 내려가 카드가 자른다
    <div
      aria-hidden="true"
      className="relative mt-auto -mb-[8.81cqw] aspect-[131/130] w-[82.39cqw] shrink-0 self-center"
    >
      <span
        className={cn(
          BACK_CARD_CLASS,
          'top-[14.62%] left-[5.19%] -rotate-10 bg-gray-150',
        )}
      />
      <span
        className={cn(
          BACK_CARD_CLASS,
          'top-[18.08%] left-[39.77%] rotate-10 bg-gray-200',
        )}
      />
      <div className="absolute top-[7.69%] left-[12.98%] h-[92.31%] w-[73.28%] rounded-8 border-2 border-gray-50 bg-gray-100 shadow-normal-small">
        {/* Safari에서 흐린 배경도 프레임의 안쪽 모서리(8px - 2px)를 따라 자른다. */}
        <div className="absolute inset-0 rounded-6 [clip-path:border-box]">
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
    </div>
  );
}
