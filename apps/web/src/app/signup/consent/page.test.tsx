// 잡으려는 실패: 내 정보를 받는 동안 머리글 아래가 로딩 없이 빈 화면인 것(#356)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SignupConsentPage from '@/app/signup/consent/page';
import { memberQueries } from '@/features/member/member-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

describe('SignupConsentPage', () => {
  it('내 정보를 받는 동안 머리글과 로딩을 보인다', () => {
    const client = makeQueryClient();
    // 내 정보 조회가 끝나지 않은 동안을 본다 — 끝나지 않는 조회를 먼저 걸어 두면 화면은 그 조회를 기다린다(흉내 없음, C-35)
    void client.prefetchQuery({
      queryKey: memberQueries.me().queryKey,
      queryFn: () => new Promise<never>(() => {}),
    });
    render(
      <QueryClientProvider client={client}>
        <SignupConsentPage />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    expect(screen.getByRole('button', { name: '뒤로 가기' })).toBeVisible();
  });
});
