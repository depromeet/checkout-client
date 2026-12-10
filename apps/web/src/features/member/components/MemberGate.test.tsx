// 잡으려는 실패: 가입 동의가 남은 회원이 안쪽 화면을 보는 것, 가입 동의로 보낼 때 돌아올 곳(지금 주소)을 잃는 것, 동의를 마친 회원을 가리는 것,
// 확인 전에 안쪽 화면이 보이거나 아예 그려지지 않는 것, 확인 전에 로딩 없이 빈 화면인 것(#180)(서버에서도 그려 둬야 Next 가 페이지를 검증한다), 실패가 경계에 닿지 않는 것,
// 지금 주소를 라우터 훅으로 읽어 동적 주소(`[itemId]`) 아래에서 빌드가 멈추는 것(#104)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { QueryErrorBoundary } from '@/components/query-boundary/QueryErrorBoundary';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { MemberGate } from '@/features/member/components/MemberGate';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import { withNextPath } from '@/lib/api/session-routes';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { ROUTES } from '@/lib/routes';

const redirect = vi.fn();

// 지금 주소는 브라우저 값으로 읽어야 한다 — 라우터 훅(usePathname 등)을 흉내 내지 않아, 부르면 시험이 깨진다(#104)
vi.mock('next/navigation', () => ({
  redirect: (path: string) => redirect(path),
}));

// 받기 전 · 실패를 만들 때 쓴다 — 캐시를 심은 시험에서는 불리지 않는다(staleTime)
const getMyInfo = vi.fn<() => Promise<never>>();

vi.mock('@/features/member/member-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/member/member-api')>()),
  getMyInfo: () => getMyInfo(),
}));

function renderGate(termsAgreementRequired: boolean | null) {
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
      <QueryErrorBoundary>
        <MemberGate>
          <p>안쪽 화면</p>
        </MemberGate>
      </QueryErrorBoundary>
    </QueryClientProvider>,
  );
}

// 실패 시험은 일부러 던진다 — React 가 잡은 오류를 console.error 로 찍는다(C-49)
beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

beforeEach(() => {
  redirect.mockClear();
  getMyInfo.mockReset();
  window.history.replaceState(null, '', '/chat?tab=1');
});

describe('MemberGate', () => {
  it('가입 동의를 마친 회원이면 안쪽 화면을 보인다', () => {
    renderGate(false);

    expect(screen.getByText('안쪽 화면')).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('가입 동의가 남았으면 지금 주소를 돌아올 곳으로 달아 가입 동의로 보낸다', () => {
    renderGate(true);

    expect(redirect).toHaveBeenCalledWith(
      withNextPath(ROUTES.signupConsent, '/chat?tab=1'),
    );
  });

  it('동적 주소에서도 지금 주소와 쿼리를 그대로 돌아올 곳으로 단다', () => {
    window.history.replaceState(null, '', '/collection/items/7?from=all');
    renderGate(true);

    expect(redirect).toHaveBeenCalledWith(
      withNextPath(ROUTES.signupConsent, '/collection/items/7?from=all'),
    );
  });

  it('내 정보를 받기 전에는 안쪽 화면을 그려 두되 가린다', () => {
    getMyInfo.mockReturnValue(new Promise(() => {}));
    renderGate(null);

    expect(screen.getByText('안쪽 화면')).not.toBeVisible();
    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeVisible();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('내 정보를 못 받으면 실패를 경계에 넘긴다', async () => {
    getMyInfo.mockRejectedValue(
      new ApiError({
        kind: 'http',
        message: '요청을 처리하지 못했어요.',
        url: '/members/me',
        status: 400,
        code: 'BAD_REQUEST',
      }),
    );
    renderGate(null);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '요청을 처리하지 못했어요.',
    );
  });
});
