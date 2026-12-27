// 잡으려는 실패: 동의를 마친 회원에게 양식을 다시 보여 A-4 를 또 저장하는 것, 돌아갈 곳(?next)을 잃는 것, 동의가 남은 회원에게 양식을 가리는 것
// 뒤로 갔을 때 쓸 표시는 MemberGate 시험이 이 입구를 그려 같이 본다
// 불러오는 중 · 실패는 경계(QueryBoundary 시험)가 본다
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SignupConsentGate } from '@/features/consent/components/SignupConsentGate';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';

const redirect = vi.fn();

vi.mock('next/navigation', () => ({
  redirect: (path: string) => redirect(path),
  useSearchParams: () => new URLSearchParams('next=/collection'),
}));

function renderGate(termsAgreementRequired: boolean) {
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
      termsAgreementRequired,
      aiTransferAgreed: true,
    }),
  );
  render(
    <QueryClientProvider client={queryClient}>
      <SignupConsentGate>
        <p>가입 동의 양식</p>
      </SignupConsentGate>
    </QueryClientProvider>,
  );
}

beforeEach(() => redirect.mockClear());

describe('SignupConsentGate', () => {
  it('가입 동의가 남았으면 양식을 보인다', () => {
    renderGate(true);

    expect(screen.getByText('가입 동의 양식')).toBeVisible();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('동의를 마친 회원이면 양식 대신 돌아갈 곳으로 보낸다', () => {
    renderGate(false);

    expect(redirect).toHaveBeenCalledWith('/collection');
  });
});
