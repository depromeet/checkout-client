'use client';

/**
 * 계정 정보 카드 — 시안 `2878:9046` · `2878:8963`(이메일 없음). 값은 내 정보(A-5): 로그인 방식 · 가린 카카오 이메일 · 가입일.
 * 카카오가 이메일을 주지 않은 회원은 "제공된 이메일 없음"(`gray/200`, COMMON-04).
 * 불러오는 중 · 불러오기 실패는 부르는 쪽의 `QueryBoundary` 가 맡는다(C-17).
 * 줄은 시안 `Settings/Info Row`(높이 52 · 위아래 14 · 양끝 정렬 · `Body 1 Normal/Medium`, 이름 `gray/400` · 값 `gray/800`) —
 * 공용 컴포넌트 세트가 아니라 여기 둔다. 카드는 흰 바탕 · 모서리 12 · 좌우 16 · 위아래 8(화면 좌우 20 은 부르는 쪽).
 */
import type { ReactNode } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import type { MyInfo } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { formatKoreaDate } from '@/lib/korea-date';

const LOGIN_PROVIDER_LABEL: Record<MyInfo['loginProvider'], string> = {
  KAKAO: '카카오',
  APPLE: '애플',
};

export function AccountInfoCard() {
  const { data } = useSuspenseQuery(memberQueries.me());
  const rows: readonly [string, ReactNode][] = [
    ['로그인 방식', LOGIN_PROVIDER_LABEL[data.loginProvider]],
    [
      '카카오 계정',
      data.email ?? <span className="text-gray-200">제공된 이메일 없음</span>,
    ],
    ['가입일', formatKoreaDate(data.joinedAt)],
  ];

  return (
    <dl className="rounded-12 bg-white px-16 py-8">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex items-center justify-between gap-8 py-14 typo-body-1-normal-medium"
        >
          <dt className="text-gray-400">{label}</dt>
          <dd className="text-gray-800">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
