'use client';

/**
 * 계정 정보 카드 — 시안 `COMMON-04 / 계정 정보` · `(이메일 없음)`. 값은 내 정보(A-5): 로그인 방식 · 가린 카카오 이메일 · 가입일.
 * 카카오가 이메일을 주지 않은 회원은 "제공된 이메일 없음"(시안 #37383c 28% → gray-700/28, COMMON-04).
 * 불러오는 중 · 불러오기 실패는 부르는 쪽의 `QueryBoundary` 가 맡는다(C-63).
 * ⚠️ 임시: 줄은 시안 `Settings/Info Row`(높이 52 · 위아래 14 · 양끝 정렬, 이름 `Foreground/Neutral/Tertiary`)를 옮긴 것 —
 * 공용 부품이 생기면 바꾼다. 카드는 흰 바탕 · 모서리 12 · 좌우 16 · 위아래 12(색은 시안에 변수 없음).
 */
import type { ReactNode } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import type { MyInfo } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { formatKoreaDate } from '@/lib/korea-date';

const LOGIN_PROVIDER_LABEL: Record<MyInfo['loginProvider'], string> = {
  KAKAO: '카카오',
};

export function AccountInfoCard() {
  const { data } = useSuspenseQuery(memberQueries.me());
  const rows: readonly [string, ReactNode][] = [
    ['로그인 방식', LOGIN_PROVIDER_LABEL[data.loginProvider]],
    [
      '카카오 계정',
      data.email ?? (
        <span className="text-gray-700/28">제공된 이메일 없음</span>
      ),
    ],
    ['가입일', formatKoreaDate(data.joinedAt)],
  ];

  return (
    <dl className="mx-20 rounded-12 bg-white px-16 py-12">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex items-center justify-between gap-8 py-14 typo-body-1-normal-medium"
        >
          <dt className="text-gray-700/61">{label}</dt>
          <dd className="text-gray-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
