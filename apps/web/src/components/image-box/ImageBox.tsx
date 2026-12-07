/**
 * 디자인 시스템 시안(Depromeet19 Design System · 🧩 Components) `Image Box` 세트를 따른다.
 * 변형: Ratio(1:1 · 3:2) → `ratio`(기본은 시안 기본 변형 1:1) — 2026-12-07 16:13 시안에서 4:3 · 3:4 · 16:9 가 빠지고 3:2 가 생겼다. 시안 설명 "Image 레이어의 채우기를 이미지로 바꿔서 사용" 대로
 * `src` 가 있으면 이미지로 채우고(`object-cover`), `null` 이면 시안 그대로 자리 표시(`Icon/image` Regular 24)를 보인다.
 * 폭은 쓰는 쪽이 `className` 으로 정하고, 높이는 비율이 정한다.
 * 토큰: 반경 `image/radius` · 바탕 `color/fill-tonal` · 아이콘 `color/text-assistive` · 아이콘 `dimension/24`.
 * 이미지는 `next/image`(`fill`)로 그린다 — 린트가 `<img>` 를 막는다. 바깥 주소 이미지는 `next.config` 의 `images.remotePatterns` 에 그 주소가 있어야 한다.
 */
import Image from 'next/image';
import type { ComponentProps } from 'react';

import { ImageIcon } from '@/components/icons/ImageIcon';
import { cn } from '@/lib/cn';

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
  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-image-radius bg-fill-tonal',
        RATIO_CLASS[ratio],
        className,
      )}
      {...props}
    >
      {src === null ? (
        <ImageIcon className="size-dimension-24 text-text-assistive" />
      ) : (
        <Image
          src={src}
          alt={alt}
          sizes={sizes}
          fill
          className="object-cover"
        />
      )}
    </div>
  );
}
