'use client';

/**
 * 마이페이지 프로필 — 시안 `COMMON-04 / 마이페이지` 의 `Profile`(위아래 8 · 좌우 20 · 사이 12 · 가운데 정렬).
 * 사진(56 · 모서리 20) · 이름(`Headline 1`). 이름은 내 정보(A-5)의 카카오 닉네임.
 * 사진에 무엇을 보여 줄지는 PRD 논의 — 정해질 때까지 회색 자리.
 * 불러오는 중 · 불러오기 실패는 부르는 쪽의 `QueryBoundary` 가 맡는다(C-63).
 * ⚠️ 임시: 사진 자리 바탕은 시안에 색이 없어(이미지 채움) `gray-100` 으로 둔다.
 */
import { useSuspenseQuery } from '@tanstack/react-query';

import { memberQueries } from '@/features/member/member-queries';

export function MypageProfile() {
  const { data } = useSuspenseQuery(memberQueries.me());

  return (
    <div className="flex flex-col items-center gap-12 px-20 py-8">
      <div
        aria-hidden="true"
        className="size-dimension-56 rounded-20 bg-gray-100"
      />
      <p className="typo-headline-1-bold text-gray-900">{data.nickname}님</p>
    </div>
  );
}
