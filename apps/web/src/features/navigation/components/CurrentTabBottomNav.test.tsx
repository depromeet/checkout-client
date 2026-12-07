// 잡으려는 실패: 회원 확인 전 · 가입 동의가 남은 사람에게 하단 탭이 보이는 것, 탭 화면이 아닌 곳(로그인 등)에서 내 정보를 물어
// 401 → 로그인 화면으로 맴도는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { CurrentTabBottomNav } from '@/features/navigation/components/CurrentTabBottomNav';
import { makeQueryClient } from '@/lib/query/get-query-client';

let pathname = '/chat';

vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

// 탭 화면에서 내 정보를 묻는지 본다 — 캐시를 심은 경우엔 다시 묻지 않는다(staleTime)
const getMyInfo = vi.fn<() => Promise<never>>(() => new Promise(() => {}));

vi.mock('@/features/member/member-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/member/member-api')>()),
  getMyInfo: () => getMyInfo(),
}));

function renderNav(termsAgreementRequired: boolean | null) {
  const queryClient = makeQueryClient();
  if (termsAgreementRequired !== null)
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
      <CurrentTabBottomNav />
    </QueryClientProvider>,
  );
}

const queryNav = () => screen.queryByRole('navigation', { name: '하단 탭' });

beforeEach(() => {
  pathname = '/chat';
  getMyInfo.mockClear();
});

describe('CurrentTabBottomNav', () => {
  it('탭 화면에서 가입 동의를 마친 회원이면 하단 탭을 보인다', () => {
    renderNav(false);

    expect(queryNav()).toBeInTheDocument();
  });

  it('가입 동의가 남았으면 보이지 않는다', () => {
    renderNav(true);

    expect(queryNav()).not.toBeInTheDocument();
  });

  it('회원 확인 전(내 정보를 받는 중)에는 보이지 않는다', () => {
    renderNav(null);

    expect(queryNav()).not.toBeInTheDocument();
    expect(getMyInfo).toHaveBeenCalledOnce();
  });

  it.each(['/collection/3', '/mypage', '/login'])(
    '탭 첫 화면이 아니면(%s) 내 정보를 묻지 않고 보이지 않는다',
    (path) => {
      pathname = path;
      renderNav(null);

      expect(queryNav()).not.toBeInTheDocument();
      expect(getMyInfo).not.toHaveBeenCalled();
    },
  );
});
