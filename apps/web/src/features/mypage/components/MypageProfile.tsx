'use client';

/**
 * 마이페이지 프로필 — 시안 `2878:9343` 의 프로필 묶음(위 12 · 아래 8 · 사이 12 · 가운데 정렬).
 * 사진(`Profile` 56 · 모서리 20 · 바탕 `gray/150`) · 이름(`Headline 1/Bold` `gray/900`). 이름은 내 정보(A-5)의 카카오 닉네임.
 * 사진은 서비스 기본 이미지(PRD COMMON-04)인데 시안의 사람 모양 그림이 코드에 아직 없어 바탕 자리만 둔다.
 * 불러오는 중 · 불러오기 실패는 부르는 쪽의 `QueryBoundary` 가 맡는다(C-63).
 */
import { useSuspenseQuery } from '@tanstack/react-query';

import { memberQueries } from '@/features/member/member-queries';

export function MypageProfile() {
  const { data } = useSuspenseQuery(memberQueries.me());

  return (
    <div className="flex flex-col items-center gap-12 pt-12 pb-8">
      <div
        aria-hidden="true"
        className="size-dimension-56 rounded-20 bg-gray-150"
      />
      <p className="typo-headline-1-bold text-gray-900">{data.nickname}님</p>
    </div>
  );
}
