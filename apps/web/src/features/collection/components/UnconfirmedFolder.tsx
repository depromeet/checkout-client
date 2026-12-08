'use client';

/**
 * 미확인 카드의 폴더 (시안 Collection (1) 카드 / 미확인, 디자인 답변).
 * 미확인 저장물 중 썸네일이 있는 최근 1개를 폴더 뒤판 모양으로 잘라 넣고, 그 위에 NOT CHECKOUT 앞판을 얹는다.
 * 썸네일이 없거나(미확인 0개 포함) 불러오지 못하면 빈 폴더 그래픽이다.
 * 뒤판 모양은 마스크 에셋을 CSS `mask-image` 로 쓴다 — 색은 쓰지 않고 모양만 쓴다.
 * 썸네일은 원본 사이트 주소라 `ImageBox` 와 같이 `unoptimized` · `no-referrer` 로 브라우저가 바로 받는다.
 */
import Image, { getImageProps } from 'next/image';
import { useState } from 'react';

import cardUnconfirmedFront from '@/assets/collection/card-unconfirmed-front.svg';
import cardUnconfirmedMask from '@/assets/collection/card-unconfirmed-mask.svg';
import cardUnconfirmed from '@/assets/collection/card-unconfirmed.svg';
import { unconfirmedThumbnail } from '@/features/collection/utils';
import { cn } from '@/lib/cn';

interface UnconfirmedFolderProps {
  thumbnailUrls: (string | null)[];
  /** 자리 (C-60) */
  className: string;
}

/** 폴더 크기 — 뒤판(마스크) · 빈 폴더 에셋과 같다 */
const FOLDER_WIDTH = 134;
const FOLDER_HEIGHT = 106;
/** 앞판 높이 — 폴더 바닥에 붙여 뒤판 위쪽 17px 만 보이게 한다 */
const FRONT_HEIGHT = 89;

// 마스크는 이미지가 아니라 CSS 값으로 써서 주소만 꺼낸다(정적 import 결과에서 해시 붙은 주소를 얻는다)
const {
  props: { src: maskSrc },
} = getImageProps({
  src: cardUnconfirmedMask,
  alt: '',
  width: FOLDER_WIDTH,
  height: FOLDER_HEIGHT,
});

const MASK_STYLE = {
  maskImage: `url("${maskSrc}")`,
  WebkitMaskImage: `url("${maskSrc}")`,
  maskSize: '100% 100%',
  WebkitMaskSize: '100% 100%',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
};

export function UnconfirmedFolder({
  thumbnailUrls,
  className,
}: UnconfirmedFolderProps) {
  // 불러오지 못한 주소를 기억한다 — 주소가 바뀌면 그 주소로 다시 시도한다
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const thumbnailUrl = unconfirmedThumbnail(thumbnailUrls);

  if (thumbnailUrl === null || thumbnailUrl === failedSrc) {
    return (
      <Image
        src={cardUnconfirmed}
        alt=""
        width={FOLDER_WIDTH}
        height={FOLDER_HEIGHT}
        className={className}
      />
    );
  }

  return (
    // ⚠️ C-56 예외: Collection (1) 미확인 카드 폴더 크기(134×106px)
    <div
      aria-hidden="true"
      className={cn('relative h-[106px] w-[134px]', className)}
    >
      <div className="absolute inset-0" style={MASK_STYLE}>
        <Image
          src={thumbnailUrl}
          alt=""
          sizes={`${FOLDER_WIDTH}px`}
          fill
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(thumbnailUrl)}
          className="object-cover"
        />
      </div>
      <Image
        src={cardUnconfirmedFront}
        alt=""
        width={FOLDER_WIDTH}
        height={FRONT_HEIGHT}
        className="absolute bottom-0 left-0"
      />
    </div>
  );
}
