/**
 * 컬렉션 탭 머리줄 — 로고만 둔다 (INSIGHT-01, 시안 5804:26562 의 `App Bar / Type=Main Logo` 높이 64).
 * 로고는 시안 글꼴(Dazzle Unicase)이 프로젝트에 없어 글자를 윤곽선으로 바꾼 SVG 에셋으로 그린다.
 */
import Image from 'next/image';

import wordmark from '@/assets/collection/wordmark-collection.svg';

export function CollectionHeader() {
  return (
    <header className="flex h-dimension-64 items-center px-20">
      {/* ⚠️ C-56 예외: 시안 로고 글자 상자 128×38px, 그 안에 글자가 그려지는 자리 (0.6, 11.4) · 너비 126px. 에셋(168×24)을 같은 비율로 줄인다 */}
      <h1 className="relative h-[38px] w-[128px]">
        <Image
          src={wordmark}
          alt="Collection"
          width={168}
          height={24}
          className="absolute top-[11.4px] left-[0.6px] h-auto w-[126px]"
        />
      </h1>
    </header>
  );
}
