// 잡으려는 실패: 이메일이 없는 회원에게 빈칸 · "null" 을 보임, 가입일 모양이 시안과 다름,
// 애플 회원의 내 정보를 스키마가 거절함(내 정보를 쓰는 화면 전체가 막힌다), 애플 회원의 이메일 줄에 카카오 이름이 붙음
// 불러오기 실패는 경계(QueryBoundary 시험)가 본다
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { AccountInfoCard } from '@/features/mypage/components/AccountInfoCard';
import { makeQueryClient } from '@/lib/query/get-query-client';

// 기획 레포 be/api-auth.md A-5 응답 예시
const MY_INFO: z.input<typeof myInfoSchema> = {
  memberId: 12,
  nickname: '나현',
  loginProvider: 'KAKAO',
  email: 'hy****@kakao.com',
  joinedAt: '2026-12-12T03:00:00Z',
  termsAgreementRequired: false,
  aiTransferAgreed: true,
};

function renderCard(info: z.input<typeof myInfoSchema>) {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    memberQueries.me().queryKey,
    myInfoSchema.parse(info),
  );
  render(
    <QueryClientProvider client={queryClient}>
      <AccountInfoCard />
    </QueryClientProvider>,
  );
}

describe('AccountInfoCard', () => {
  it('로그인 방식 · 가린 이메일 · 가입일을 보여 준다', () => {
    renderCard(MY_INFO);

    expect(screen.getByText('카카오')).toBeInTheDocument();
    expect(screen.getByText('hy****@kakao.com')).toBeInTheDocument();
    expect(screen.getByText('2026.12.12')).toBeInTheDocument();
  });

  it('애플 회원의 내 정보도 받아 로그인 방식을 "애플"로 보여 준다', () => {
    renderCard({
      ...MY_INFO,
      loginProvider: 'APPLE',
      email: 'ab****@privaterelay.appleid.com',
    });

    expect(screen.getByText('애플')).toBeInTheDocument();
    expect(screen.getByText('이메일')).toBeInTheDocument();
    expect(
      screen.getByText('ab****@privaterelay.appleid.com'),
    ).toBeInTheDocument();
  });

  it('이메일을 받지 못했으면 "제공된 이메일 없음"', () => {
    renderCard({ ...MY_INFO, email: null });

    expect(screen.getByText('제공된 이메일 없음')).toBeInTheDocument();
  });
});
