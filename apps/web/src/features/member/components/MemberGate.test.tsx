// 잡으려는 실패: 가입 동의가 남은 회원이 안쪽 화면을 보는 것, 가입 동의로 보낼 때 돌아올 곳(지금 주소)을 잃는 것, 동의를 마친 회원을 가리는 것,
// 확인 전에 안쪽 화면이 보이거나 아예 그려지지 않는 것, 확인 전에 로딩 없이 빈 화면인 것(#180)(서버에서도 그려 둬야 Next 가 페이지를 검증한다), 실패가 경계에 닿지 않는 것,
// 이미 들여보낸 뒤 다시 받기가 실패했다고 쓰던 화면이 오류로 바뀌는 것(#519),
// 가입 동의에서 뒤로 갔는데 가입 동의가 다시 뜨는 것 · 약관이 바뀐 회원까지 로그아웃시키는 것(#416),
// 지금 주소를 라우터 훅으로 읽어 동적 주소(`[itemId]`) 아래에서 빌드가 멈추는 것(#104),
// 내 정보가 화면보다 먼저 와서 서버 HTML 과 어긋나 로딩에서 멈추는 것(#527)
import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { QueryErrorBoundary } from '@/components/query-boundary/QueryErrorBoundary';
import { SignupConsentGate } from '@/features/consent/components/SignupConsentGate';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { MemberGate } from '@/features/member/components/MemberGate';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import { clearSession } from '@/lib/api/session';
import { withNextPath } from '@/lib/api/session-routes';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { ROUTES } from '@/lib/routes';

const redirect = vi.fn();

// 지금 주소는 브라우저 값으로 읽어야 한다 — 라우터 훅(usePathname 등)을 흉내 내지 않아, 부르면 시험이 깨진다(#104)
vi.mock('next/navigation', () => ({
  redirect: (path: string) => redirect(path),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/api/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api/session')>()),
  clearSession: vi.fn(),
}));

// 받기 전 · 실패를 만들 때 쓴다 — 캐시를 심은 시험에서는 불리지 않는다(staleTime)
const getMyInfo = vi.fn<() => Promise<never>>();

vi.mock('@/features/member/member-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/member/member-api')>()),
  getMyInfo: () => getMyInfo(),
}));

function makeClient(termsAgreementRequired: boolean | null) {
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
  return queryClient;
}

function renderGate(termsAgreementRequired: boolean | null) {
  const queryClient = makeClient(termsAgreementRequired);
  render(
    <QueryClientProvider client={queryClient}>
      <QueryErrorBoundary>
        <MemberGate>
          <p>안쪽 화면</p>
        </MemberGate>
      </QueryErrorBoundary>
    </QueryClientProvider>,
  );
  return queryClient;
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
    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    expect(redirect).not.toHaveBeenCalled();
  });

  it('서버가 그린 화면을 이어받기 전에 내 정보가 와 있어도 서버와 어긋나지 않고 안쪽 화면을 보인다', () => {
    const gate = (termsAgreementRequired: boolean | null) => (
      <QueryClientProvider client={makeClient(termsAgreementRequired)}>
        <MemberGate>
          <p>안쪽 화면</p>
        </MemberGate>
      </QueryClientProvider>
    );
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(gate(null));
    const onRecoverableError = vi.fn();

    render(gate(false), { container, hydrate: true, onRecoverableError });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(screen.getByText('안쪽 화면')).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();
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

  it('들여보낸 뒤 내 정보를 다시 받다 실패하면 안쪽 화면을 그대로 둔다', async () => {
    const error = new ApiError({
      kind: 'http',
      message: '요청을 처리하지 못했어요.',
      url: '/members/me',
      status: 400,
      code: 'BAD_REQUEST',
    });
    getMyInfo.mockRejectedValue(error);
    const queryClient = renderGate(false);

    const { queryKey } = memberQueries.me();
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey });
      // React Query 는 결과를 다음 차례(setTimeout 0)에 화면에 알린다 — 그려진 뒤에 본다
      await new Promise((resolve) => setTimeout(resolve));
    });

    expect(queryClient.getQueryState(queryKey)).toMatchObject({ error });
    expect(screen.getByText('안쪽 화면')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  describe('가입 동의에서 뒤로 가 돌아왔을 때', () => {
    const replaceMock = vi.fn();

    beforeEach(() => {
      replaceMock.mockReset();
      vi.mocked(clearSession).mockReset().mockResolvedValue(undefined);
      vi.stubGlobal('location', { ...window.location, replace: replaceMock });
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      window.sessionStorage.clear();
    });

    /** 저장된 문서를 새로 그린 것처럼 — jsdom 에는 문서를 연 방법이 없다 */
    function stubHistoryLoad() {
      class NavigationTiming {
        type = 'back_forward';
      }
      vi.stubGlobal('PerformanceNavigationTiming', NavigationTiming);
      vi.stubGlobal('performance', {
        getEntriesByType: () => [new NavigationTiming()],
      });
    }

    function restoreFromBackForwardCache() {
      act(() => {
        window.dispatchEvent(
          new PageTransitionEvent('pageshow', { persisted: true }),
        );
      });
    }

    /** 가입 동의 양식을 보고 그 화면을 떠난다 */
    function visitConsent() {
      render(
        <QueryClientProvider client={makeClient(true)}>
          <SignupConsentGate>
            <p>가입 동의 양식</p>
          </SignupConsentGate>
        </QueryClientProvider>,
      );
      cleanup();
    }

    it('동의가 남았으면 로그인을 지우고 로그인 화면으로 기록을 바꿔 보낸다', async () => {
      visitConsent();
      stubHistoryLoad();
      renderGate(true);

      expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
      await waitFor(() =>
        expect(replaceMock).toHaveBeenCalledWith(ROUTES.login),
      );
      expect(clearSession).toHaveBeenCalledTimes(1);
      expect(redirect).not.toHaveBeenCalled();
    });

    it('로그인을 지우지 못해도 로그인 화면으로 보낸다', async () => {
      vi.mocked(clearSession).mockRejectedValue(new Error('연결 끊김'));
      visitConsent();
      stubHistoryLoad();
      renderGate(true);

      await waitFor(() =>
        expect(replaceMock).toHaveBeenCalledWith(ROUTES.login),
      );
    });

    it('뒤로 가기 캐시에서 옛 화면이 되살아나도 로딩으로 가리고 로그인 화면으로 보낸다', async () => {
      renderGate(false);
      // 이 화면이 멈춰 있는 동안 같은 탭에서 가입 동의를 봤다
      const { unmount } = render(
        <QueryClientProvider client={makeClient(true)}>
          <SignupConsentGate>
            <p>가입 동의 양식</p>
          </SignupConsentGate>
        </QueryClientProvider>,
      );
      unmount();

      restoreFromBackForwardCache();

      expect(screen.getByText('안쪽 화면')).not.toBeVisible();
      await waitFor(() =>
        expect(replaceMock).toHaveBeenCalledWith(ROUTES.login),
      );
    });

    it('가입 동의를 본 적 없으면(약관이 바뀐 회원) 로그인을 지우지 않고 가입 동의로 보낸다', () => {
      stubHistoryLoad();
      renderGate(true);

      expect(redirect).toHaveBeenCalledWith(
        withNextPath(ROUTES.signupConsent, '/chat?tab=1'),
      );
      expect(clearSession).not.toHaveBeenCalled();
    });

    it('뒤로 가기로 온 것이 아니면 가입 동의로 보낸다', () => {
      visitConsent();
      renderGate(true);

      expect(redirect).toHaveBeenCalled();
      expect(clearSession).not.toHaveBeenCalled();
    });

    it('동의를 마쳤으면 그 뒤 뒤로 가기에 로그인을 지우지 않는다', () => {
      visitConsent();
      renderGate(false);
      restoreFromBackForwardCache();

      expect(screen.getByText('안쪽 화면')).toBeVisible();
      expect(clearSession).not.toHaveBeenCalled();
    });
  });
});
