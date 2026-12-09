/**
 * 저장물 카드의 이미지 자리 대체 그래픽 — 폴더 (시안 "Collection Case별 Card" B · C · A / Image failed, IMPORT-05).
 * 카드 아래로 잘린 모양 그대로 내보낸 에셋이라 카드 바닥에 붙여 놓는다.
 */
import Image from 'next/image';

import itemFallback from '@/assets/collection/item-fallback.svg';

export function ItemFallbackArt() {
  return (
    <Image
      src={itemFallback}
      alt=""
      width={133}
      height={116}
      className="mt-auto max-w-none shrink-0"
    />
  );
}
