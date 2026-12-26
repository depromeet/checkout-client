// 잡으려는 실패: 회원 확인 전 · 가입 동의가 남은 사람에게 하단 탭이 보이는 것, 탭 화면이 아닌 곳(로그인 등)에서 내 정보를 물어
// 401 → 로그인 화면으로 맴도는 것, 탭 화면이 아닌 곳에서 내 정보를 무효화하면 하단 탭이 남긴 설정 때문에 다시 받기가 실패하는 것(#355)
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type MyInfo,
  myInfoSchema,
} from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { CurrentTabBottomNav } from '@/features/navigation/components/CurrentTabBottomNav';
import { makeQueryClient } from '@/lib/query/get-query-client';

let pathname = '/chat';

vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({}),
}));

// 탭 화면에서 내 정보를 묻는지 본다 — 캐시를 심은 경우엔 다시 묻지 않는다(staleTime)
const getMyInfo = vi.fn<() => Promise<MyInfo>>(() => new Promise(() => {}));

vi.mock('@/features/member/member-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/member/member-api')>()),
  getMyInfo: () => getMyInfo(),
}));

// 기획 레포 be/api-auth.md A-5 응답 예시
function myInfo(termsAgreementRequired: boolean) {
  return myInfoSchema.parse({
    memberId: 12,
    nickname: '나현',
    loginProvider: 'KAKAO',
    email: 'hy****@kakao.com',
    joinedAt: '2026-12-12T03:00:00Z',
    termsAgreementRequired,
    aiTransferAgreed: true,
  });
}

// 같은 내 정보를 보는 다른 화면(화면 입구 MemberGate 등) — 하단 탭보다 먼저 그려 하단 탭이 마지막으로 설정을 넣게 한다
function OtherMeReader() {
  useQuery(memberQueries.me());
  return null;
}

function renderNav(
  termsAgreementRequired: boolean | null,
  { withOtherReader = false } = {},
) {
  const queryClient = makeQueryClient();
  if (termsAgreementRequired !== null)
    queryClient.setQueryData(
      memberQueries.me().queryKey,
      myInfo(termsAgreementRequired),
    );
  render(
    <QueryClientProvider client={queryClient}>
      {withOtherReader && <OtherMeReader />}
      <CurrentTabBottomNav />
    </QueryClientProvider>,
  );
  return queryClient;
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

  it('가져오기에서는 켜진 탭 없이 보인다 — 뒤로 가기가 없어 하단 탭으로 나간다', () => {
    pathname = '/import';
    renderNav(false);

    expect(queryNav()).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { current: 'page' }),
    ).not.toBeInTheDocument();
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

  it.each(['/collection/3', '/mypage/account', '/login'])(
    '하단 탭이 없는 화면이면(%s) 내 정보를 묻지 않고 보이지 않는다',
    (path) => {
      pathname = path;
      renderNav(null);

      expect(queryNav()).not.toBeInTheDocument();
      expect(getMyInfo).not.toHaveBeenCalled();
    },
  );

  it('탭 화면이 아닌 곳에서 내 정보를 무효화하면 다른 화면이 보는 내 정보를 첫 시도에 다시 받는다', async () => {
    pathname = '/mypage/privacy';
    const queryClient = renderNav(false, { withOtherReader: true });
    getMyInfo.mockResolvedValue(myInfo(false));

    // 동의 · 철회 훅의 refetchMember 와 같은 무효화
    void queryClient.invalidateQueries({ queryKey: memberQueries.all });

    // 첫 시도가 실패하면 재시도(라이브러리 기본 대기 1초) 때에야 묻는다 — 그 전에 물었는지 본다
    await waitFor(() => expect(getMyInfo).toHaveBeenCalledOnce(), {
      timeout: 500,
    });
  });
});
