/**
 * 저장물 카드의 이미지 자리 대체 그래픽 — 폴더 (시안 "Collection Case별 Card" B · C · A / Image failed, IMPORT-05).
 * 카드 아래로 잘린 모양 그대로 내보낸 에셋이라 카드 바닥에 붙여 놓는다.
 * 자리는 159 폭 대시보드 시안(B 카드 — 스택 (10, 60) 안 폴더 (8, 46))을 따른다(디자인 답변 12/10).
 * 진열 칸 폭(`@container`)에 비례해 커진다 — 칸이 넓어져도 카드와 그래픽의 비율이 같다(#223).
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
      // ⚠️ C-56 예외: 에셋 133×116 은 폴더가 (10.5, 46) 에 있는 스택 그림이라, 폴더가 카드 왼쪽 18 에 오게
      // 에셋 왼쪽을 카드 왼쪽 7.5 에 둔다(카드 안쪽 여백 10 을 빼 -2.5). 너비는 칸 폭 159 에 대한 비율
      className="mt-auto ml-[calc(4.72cqw_-_10px)] h-auto w-[83.65cqw] max-w-none shrink-0 self-start"
    />
  );
}
