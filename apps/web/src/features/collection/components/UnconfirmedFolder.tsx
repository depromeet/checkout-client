'use client';

/**
 * 미확인 카드의 폴더 (시안 Collection (1) 카드 / 미확인, 디자인 답변).
 * 미확인 저장물 중 썸네일이 있는 최근 1개를 사진 카드로 폴더 뒤판과 NOT CHECKOUT 앞판 사이에 끼워,
 * 앞판 위로 솟아 보이게 한다.
 * 썸네일이 없거나(미확인 0개 포함) 불러오지 못하면 빈 폴더 그래픽이다.
 * 썸네일은 원본 사이트 주소라 `ImageBox` 와 같이 `unoptimized` · `no-referrer` 로 브라우저가 바로 받는다.
 */
import Image from 'next/image';
import { useState } from 'react';

import cardUnconfirmedBack from '@/assets/collection/card-unconfirmed-back.svg';
import cardUnconfirmedFront from '@/assets/collection/card-unconfirmed-front.svg';
import cardUnconfirmed from '@/assets/collection/card-unconfirmed.svg';
import { unconfirmedThumbnail } from '@/features/collection/utils';
import { cn } from '@/lib/cn';

interface UnconfirmedFolderProps {
  thumbnailUrl: string | null;
  /** 자리 (C-60) — 폴더 바닥 기준으로 잡는다 */
  className: string;
}

/** 폴더 폭 · 높이 — 빈 폴더 · 뒤판 에셋과 같다 */
const FOLDER_WIDTH = 134;
const FOLDER_HEIGHT = 106;
/** 앞판 높이 — 폴더 바닥에 붙는다 */
const FRONT_HEIGHT = 89;
/** 사진 카드 한 변 — 화면에서 차지하는 폭(`sizes`)에도 쓴다 */
const PHOTO_SIZE = 80;

export function UnconfirmedFolder({
  thumbnailUrl: serverThumbnailUrl,
  className,
}: UnconfirmedFolderProps) {
  // 불러오지 못한 주소를 기억한다 — 주소가 바뀌면 그 주소로 다시 시도한다
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const thumbnailUrl = unconfirmedThumbnail(serverThumbnailUrl);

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
    // 시안 Collection (1) 미확인 카드 그룹(134×122): 사진 카드 왼쪽 26 · 위 0, 뒤판 위 16, 앞판 바닥
    // ⚠️ C-56 예외: 그룹 크기(134×122px) · 사진 카드(80×80px, 왼쪽 26px)
    // 사진 카드 테두리는 시안의 바깥(outside) 선 3px gray/100 — 크기를 바꾸지 않게 outline 으로 그린다
    <div
      aria-hidden="true"
      className={cn('relative h-[122px] w-[134px]', className)}
    >
      <Image
        src={cardUnconfirmedBack}
        alt=""
        width={FOLDER_WIDTH}
        height={FOLDER_HEIGHT}
        className="absolute top-16 left-0"
      />
      <div className="absolute top-0 left-[26px] size-[80px] overflow-hidden rounded-8 bg-gray-100 outline-3 outline-gray-100">
        <Image
          src={thumbnailUrl}
          alt=""
          sizes={`${PHOTO_SIZE}px`}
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
