/**
 * 컬렉션 탭 머리말 — 이름 · 마이페이지 입구(사람 아이콘) · 안내 한 줄 (시안 Collection (1) Header · Subtitle).
 * 설정 · 마이페이지는 컬렉션에서 들어간다 (INSIGHT-01 · COMMON-04).
 * 로고는 시안 글꼴(Dazzle Unicase)이 프로젝트에 없어 글자를 윤곽선으로 바꾼 SVG 에셋으로 그린다.
 */
import Image from 'next/image';
import Link from 'next/link';

import wordmark from '@/assets/collection/wordmark-collection.svg';
import { UserIcon } from '@/components/icons/UserIcon';
import { ROUTES } from '@/lib/routes';

export function CollectionHeader() {
  return (
    <header className="flex flex-col gap-10 pb-20">
      <div className="flex items-center justify-between pt-8 pr-16 pl-20">
        {/* ⚠️ C-56 예외: Collection (1) Header 로고 글자 상자 높이(38px) */}
        <h1 className="flex h-[38px] items-center">
          <Image src={wordmark} alt="Collection" width={168} height={24} />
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
