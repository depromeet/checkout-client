// 잡으려는 실패: 내 정보의 카카오 닉네임이 아닌 이름을 보이는 것
// 불러오기 실패는 경계(QueryBoundary 시험)가 본다
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { MypageProfile } from '@/features/mypage/components/MypageProfile';
import { makeQueryClient } from '@/lib/query/get-query-client';

describe('MypageProfile', () => {
  it('카카오 닉네임에 "님"을 붙여 보여 준다', () => {
    const queryClient = makeQueryClient();
    queryClient.setQueryData(
      memberQueries.me().queryKey,
      // 기획 레포 be/api-auth.md A-5 응답 예시
      myInfoSchema.parse({
        memberId: 12,
        nickname: '나현',
        loginProvider: 'KAKAO',
        email: 'hy****@kakao.com',
        joinedAt: '2026-12-12T03:00:00Z',
        termsAgreementRequired: false,
        aiTransferAgreed: true,
      }),
    );
    render(
      <QueryClientProvider client={queryClient}>
        <MypageProfile />
      </QueryClientProvider>,
    );

    expect(screen.getByText('나현님')).toBeInTheDocument();
  });
});
