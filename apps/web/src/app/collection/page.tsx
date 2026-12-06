import Link from 'next/link';

import { ROUTES } from '@/lib/routes';

// 컬렉션 탭 메인 — 탭 연결만 해 둔 빈 페이지다(이슈 #12).
// 화면 내용과 하위 화면(저장물 목록 · 저장물 상세, INSIGHT-01~06)은 컬렉션 담당이 만든다. 하위 경로는 `@/lib/routes` 의 `ROUTES` 에 더한다.
export default function CollectionPage() {
  return (
    <>
      <h1 className="sr-only">컬렉션</h1>
      {/* ⚠️ 임시 입구 — 지울 예정. PRD COMMON-04 의 입구는 "컬렉션 맨 위 오른쪽 설정 아이콘"인데 아이콘(시안 `icon/set`)과 컬렉션 헤더가 아직 없어,
          마이페이지 흐름을 이어 보려고 글자 링크만 둔다. 컬렉션 헤더를 만들 때 설정 아이콘 링크로 바꾸고 이 줄을 지운다 */}
      <div className="flex justify-end px-20 pt-8">
        <Link
          href={ROUTES.mypage}
          className="py-12 typo-body-2-normal-medium text-gray-900 underline focus-visible:outline-2 focus-visible:outline-gray-900"
        >
          마이페이지
        </Link>
      </div>
    </>
  );
}
