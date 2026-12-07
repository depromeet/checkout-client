'use client';

/**
 * 디자인 시스템 시안(Depromeet19 Design System · 🧩 Components) `Image Box` 세트를 따른다.
 * 변형: Ratio(1:1 · 3:2) → `ratio`(기본은 시안 기본 변형 1:1) — 2026-12-07 16:13 시안에서 4:3 · 3:4 · 16:9 가 빠지고 3:2 가 생겼다. 시안 설명 "Image 레이어의 채우기를 이미지로 바꿔서 사용" 대로
 * `src` 가 있으면 이미지로 채우고(`object-cover`), `null` 이거나 쓸 수 없는 주소(C-53 `isSafeUrl`)거나 불러오지 못하면 시안 그대로 자리 표시(`Icon/image` 24)를 보인다.
 * 폭은 쓰는 쪽이 `className` 으로 정하고, 높이는 비율이 정한다.
 * 토큰: 반경 `image/radius` · 바탕 `color/fill-tonal` · 아이콘 `color/text-assistive` · 아이콘 `dimension/24`.
 * 이미지는 `next/image`(`fill`)로 그린다 — 린트가 `<img>` 를 막는다. 썸네일은 원본 사이트 주소를 그대로 받아 도메인이 정해져 있지 않아
 * `remotePatterns` 로 허용할 수 없다 — `unoptimized` 로 브라우저가 그 주소를 바로 불러오고, 우리 페이지 주소는 넘기지 않는다(`no-referrer`).
 * 서버가 대신 받아 오는 프록시는 두지 않는다 — 아무 주소나 서버가 요청하게 돼(SSRF) 위험하다.
 * 불러오지 못하면 자리 표시로 돌아간다(PRD IMPORT-05 "나머지는 대체 이미지" — 대체 이미지 그림을 받으면 그 자리에 넣는다).
 */
import Image from 'next/image';
import { useState } from 'react';
import type { ComponentProps } from 'react';

import { ImageIcon } from '@/components/icons/ImageIcon';
import { cn } from '@/lib/cn';
import { isSafeUrl } from '@/lib/safe-url';

type ImageBoxRatio = '1:1' | '3:2';

interface ImageBoxBaseProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** 시안 기본 변형 Ratio=1:1 */
  ratio?: ImageBoxRatio;
}

interface ImageBoxWithImageProps extends ImageBoxBaseProps {
  src: string;
  /** 이미지 설명 — 꾸밈 이미지면 빈 문자열 */
  alt: string;
  /** `next/image` 의 `sizes` — 화면에서 차지하는 폭(예: `'50vw'`) */
  sizes: string;
}

interface ImageBoxEmptyProps extends ImageBoxBaseProps {
  /** 이미지가 없으면 자리 표시를 보인다 */
  src: null;
  alt?: never;
  sizes?: never;
}

type ImageBoxProps = ImageBoxWithImageProps | ImageBoxEmptyProps;

const RATIO_CLASS: Record<ImageBoxRatio, string> = {
  '1:1': 'aspect-square',
  '3:2': 'aspect-3/2',
};

export function ImageBox({
  ratio = '1:1',
  src,
  alt,
  sizes,
  className,
  ...props
}: ImageBoxProps) {
  // 불러오지 못한 주소를 기억한다 — `src` 가 바뀌면 그 주소로 다시 시도한다
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showsImage = src !== null && src !== failedSrc && isSafeUrl(src);

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-image-radius bg-fill-tonal',
        RATIO_CLASS[ratio],
        className,
      )}
      {...props}
    >
      {showsImage ? (
        <Image
          src={src}
          alt={alt}
          sizes={sizes}
          fill
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="object-cover"
        />
      ) : (
        <ImageIcon className="size-dimension-24 text-text-assistive" />
      )}
    </div>
  );
}
