/**
 * 컬렉션 탭 머리말 — 이름 · 마이페이지 입구(사람 아이콘) · 안내 한 줄 (시안 Collection (1) Header · Subtitle).
 * 마이페이지는 하단 탭에도 있지만 시안 머리에 그대로 있어 둔다 (INSIGHT-01 · COMMON-04).
 * 로고는 시안 글꼴(Dazzle Unicase)이 프로젝트에 없어 글자를 윤곽선으로 바꾼 SVG 에셋으로 그린다.
 * 머리는 시안 `App Bar / Type=Main Logo`(3657:9510) — 위 12 · 좌 20 · 우 16 · 아래 16, 로고 줄(40)과 부제 사이 4 → 높이 92.
 */
import Image from 'next/image';
import Link from 'next/link';

import wordmark from '@/assets/collection/wordmark-collection.svg';
import { UserIcon } from '@/components/icons/UserIcon';
import { ROUTES } from '@/lib/routes';

export function CollectionHeader() {
  return (
    <header className="flex flex-col gap-4 pt-12 pb-16">
      <div className="flex items-center justify-between pr-16 pl-20">
        {/* ⚠️ C-56 예외: 시안 로고 글자 상자 141×38px, 그 안의 글자 자리 (1, 11) · 너비 137.5px —
            글자 자리 · 너비는 시안 그림(2배)에서 잰 값이다. 에셋(168×24)을 같은 비율로 줄인다 */}
        <h1 className="relative h-[38px] w-[141px] shrink-0">
          <Image
            src={wordmark}
            alt="Collection"
            width={168}
            height={24}
            className="absolute top-[11px] left-[1px] h-auto w-[137.5px]"
          />
        </h1>
        <Link
          href={ROUTES.mypage}
          aria-label="마이페이지"
          className="flex size-dimension-40 shrink-0 items-center justify-center rounded-10 text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
        >
          <UserIcon className="size-dimension-20" />
        </Link>
      </div>
      <p className="px-20 typo-label-1-normal-regular text-gray-500">
        오늘은 어떤 정보를 꺼내볼까요?
      </p>
    </header>
  );
}
