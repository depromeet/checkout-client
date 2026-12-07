/**
 * 컬렉션 탭 머리말 — 이름 · 설정 입구 · 안내 한 줄 (시안 Header · Subtitle).
 * 설정 · 마이페이지는 컬렉션에서 들어간다 (INSIGHT-01 · COMMON-04).
 * ⚠️ 시안 로고 글꼴(Dazzle Unicase)이 프로젝트에 없어 불러오기 실패 시안처럼 Pretendard `Title 2/Bold` 글자로 둔다.
 */
import Link from 'next/link';

import { GearSixIcon } from '@/components/icons/GearSixIcon';
import { ROUTES } from '@/lib/routes';

export function CollectionHeader() {
  return (
    <header className="flex flex-col gap-10 pb-20">
      <div className="flex items-center justify-between px-20 pt-8">
        <h1 className="typo-title-2-bold text-text-strong">Collection</h1>
        <Link
          href={ROUTES.mypage}
          aria-label="설정"
          className="text-text-neutral focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong"
        >
          <GearSixIcon className="size-dimension-24" />
        </Link>
      </div>
      <p className="px-20 typo-label-1-normal-regular text-text-alternative">
        모아둔 관심사를 둘러보세요.
      </p>
    </header>
  );
}
