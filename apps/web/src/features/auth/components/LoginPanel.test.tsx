// 잡으려는 실패: 로그인 실패가 화면에 안 보임, 로그인 뒤 돌아갈 곳이 카카오 로그인 주소에 안 실림,
// 앞 계정의 액세스 토큰이 남아 새 로그인 뒤에도 쓰임, 실패 안내가 닫히지 않음,
// 주소에 error 가 남아 새로고침 · 뒤로 가기에 다시 뜸 · 지우며 next 까지 지움 · 방문 기록을 쌓음,
// 실패 안내가 가운데 묶음에 끼어 그래픽 · 버튼 자리를 밀어냄(#247),
// 애플 로그인 링크에 돌아갈 곳이 안 실림 · 옛 앱에 애플 버튼이 보임 · 시행일 전 운영 웹에 보임 · 심사받는 새 앱에서 숨음(#405),
// 카카오톡에서 돌아온 뒤 서버 로그인 동안 로그인 화면이 남음 · 승인 없이 돌아오거나 뒤로 가기 캐시로 되살아나면 로딩이 남음(#329),
// 로그인한 뒤 뒤로 가기로 돌아오면 로그인 화면이 다시 보임 · 로그인하지 않고 돌아왔는데 로그인 화면이 안 나옴(#398),
// 떠날 때 로딩으로 덮지 않아 iPhone 에서 밀어서 돌아오는 동안 로그인 화면이 비침 · 새 탭으로 열었거나 이동이 멈췄는데 로딩에 갇힘(#398),
// 앱에서 카카오 버튼을 눌렀는데 카카오톡이 열릴 때까지 화면에 반응이 없음 · 그사이 로그인 화면이 다시 비침 · 카카오톡이 안 나왔는데 로딩에 갇힘(#336),
// 가입 동의에서 뒤로 왔는데 로그인 화면 대신 가입 동의가 다시 뜸 · 동의가 남았는지 모를 때 로그인을 지워 버림(#398)
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toAppUserAgent } from '@checkout/shared';

import { LoginPanel } from '@/features/auth/components/LoginPanel';
import { startKakaoTalkLogin } from '@/features/auth/kakao-talk-login';
import type { MyInfo } from '@/features/member/api/get-my-info.schema';
import { getMyInfo } from '@/features/member/member-api';
import { getAccessToken, setAccessToken } from '@/lib/api/access-token';
import { clearSession, isSignedIn } from '@/lib/api/session';

const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));
const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));

// 카카오 SDK 를 불러 카카오톡을 여는 외부 경계 — 코드를 받았다고 알리는 것만 흉내 낸다
vi.mock('@/features/auth/kakao-talk-login', () => ({
  startKakaoTalkLogin: vi.fn(() => Promise.resolve()),
}));

// 로그인 여부는 proxy 가 요청을 다른 곳으로 보내는지로 안다 — 네트워크 경계라 답만 흉내 낸다
vi.mock('@/lib/api/session', () => ({
  isSignedIn: vi.fn(() => Promise.resolve(false)),
  clearSession: vi.fn(() => Promise.resolve()),
}));

// 서버 API 경계 — 가입 동의가 남았는지만 바꿔 가며 본다
vi.mock('@/features/member/member-api', () => ({ getMyInfo: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => searchParams.current,
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  searchParams.current = new URLSearchParams();
  window.localStorage.clear();
  vi.clearAllMocks();
  vi.useRealTimers();
});

/** 그래픽과 버튼을 모은 가운데 묶음 */
function centerGroup() {
  const group = screen.getByRole('main').firstElementChild;
  if (group === null) throw new Error('가운데 묶음이 없다');
  return group;
}

function myInfo(termsAgreementRequired: boolean): MyInfo {
  return {
    memberId: 1,
    nickname: '회원',
    loginProvider: 'KAKAO',
    email: null,
    joinedAt: '2026-12-01T00:00:00Z',
    termsAgreementRequired,
    aiTransferAgreed: !termsAgreementRequired,
  };
}

/** 뒤로 가기 캐시에서 되살아난 것처럼 알린다 */
function restoreFromBackForwardCache() {
  act(() => {
    window.dispatchEvent(
      new PageTransitionEvent('pageshow', { persisted: true }),
    );
  });
}

/** 로그인 화면이 로딩으로 덮여 있나 — 덮이면 가운데 묶음을 누를 수 없고 불러오는 중이라고 알린다 */
function isCovered() {
  return (
    centerGroup().hasAttribute('inert') &&
    screen.queryByText('불러오는 중') !== null
  );
}

/** 로그인 버튼을 누른다 — jsdom 은 페이지 이동을 못 해 경고를 내므로 누른 뒤의 이동만 막는다 */
function pressLogin(name: string, init?: MouseEventInit) {
  document.addEventListener('click', (event) => event.preventDefault(), {
    once: true,
  });
  fireEvent.click(screen.getByRole('link', { name }), init);
}

describe('LoginPanel', () => {
  it('카카오 로그인 링크에 돌아갈 곳을 싣는다', () => {
    searchParams.current = new URLSearchParams({ next: '/items?tab=1' });

    render(<LoginPanel isAppleLoginOpenOnWeb />);

    expect(screen.getByRole('link', { name: '카카오 로그인' })).toHaveAttribute(
      'href',
      '/auth/kakao/login?next=%2Fitems%3Ftab%3D1',
    );
  });

  it('애플 로그인 링크에 돌아갈 곳을 싣는다', () => {
    searchParams.current = new URLSearchParams({ next: '/items?tab=1' });

    render(<LoginPanel isAppleLoginOpenOnWeb />);

    expect(
      screen.getByRole('link', { name: 'Apple로 로그인' }),
    ).toHaveAttribute('href', '/auth/apple/login?next=%2Fitems%3Ftab%3D1');
  });

  it('애플 화면을 앱 밖에서 여는 옛 앱에서는 애플 버튼만 숨긴다', () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 ${toAppUserAgent('1.0.0')}`,
    );

    render(<LoginPanel isAppleLoginOpenOnWeb />);

    expect(
      screen.queryByRole('link', { name: 'Apple로 로그인' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '카카오 로그인' }),
    ).toBeInTheDocument();
  });

  it('웹에 열기 전에는 브라우저에서 애플 버튼을 숨기고, 새 앱에서는 보인다', () => {
    const { unmount } = render(<LoginPanel isAppleLoginOpenOnWeb={false} />);
    expect(
      screen.queryByRole('link', { name: 'Apple로 로그인' }),
    ).not.toBeInTheDocument();
    unmount();

    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 ${toAppUserAgent('1.1.0')}`,
    );
    render(<LoginPanel isAppleLoginOpenOnWeb={false} />);
    expect(
      screen.getByRole('link', { name: 'Apple로 로그인' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['AUTH_INVALID_OAUTH_CODE', '로그인하지 못했어요. 다시 로그인해 주세요.'],
    [
      'AUTH_OAUTH_UNAVAILABLE',
      '카카오에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
    ],
    [
      'APPLE_UNAVAILABLE',
      '애플에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
    ],
    ['AUTH_REDIRECT_URI_NOT_ALLOWED', '로그인하지 못했어요.'],
  ])('로그인이 %s 로 실패해 돌아오면 토스트로 알린다', (error, message) => {
    searchParams.current = new URLSearchParams({ error });

    render(<LoginPanel isAppleLoginOpenOnWeb />);

    expect(screen.getByRole('status')).toHaveTextContent(message);
  });

  it('실패 토스트는 3초 뒤 닫힌다', () => {
    vi.useFakeTimers();
    searchParams.current = new URLSearchParams({
      error: 'AUTH_OAUTH_UNAVAILABLE',
    });
    render(<LoginPanel isAppleLoginOpenOnWeb />);

    act(() => vi.advanceTimersByTime(2_999));
    expect(screen.getByRole('status')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('띄운 뒤 주소에서 error 만 지우고 방문 기록을 쌓지 않는다', () => {
    searchParams.current = new URLSearchParams({
      error: 'AUTH_INVALID_OAUTH_CODE',
      next: '/items',
    });

    render(<LoginPanel isAppleLoginOpenOnWeb />);

    expect(router.replace).toHaveBeenCalledWith('/login?next=%2Fitems', {
      scroll: false,
    });
    expect(router.push).not.toHaveBeenCalled();
  });

  it('error 가 없으면 주소를 건드리지 않는다', () => {
    searchParams.current = new URLSearchParams({ next: '/items' });

    render(<LoginPanel isAppleLoginOpenOnWeb />);

    expect(router.replace).not.toHaveBeenCalled();
  });

  it('모르는 error 값은 띄우지 않는다', () => {
    searchParams.current = new URLSearchParams({ error: '<script>' });

    render(<LoginPanel isAppleLoginOpenOnWeb />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('실패해도 그래픽 · 버튼 묶음은 오류 없을 때와 같다', () => {
    const { unmount } = render(<LoginPanel isAppleLoginOpenOnWeb />);
    const withoutError = centerGroup().outerHTML;
    unmount();

    searchParams.current = new URLSearchParams({
      error: 'AUTH_OAUTH_UNAVAILABLE',
    });
    render(<LoginPanel isAppleLoginOpenOnWeb />);

    expect(centerGroup().outerHTML).toBe(withoutError);
    expect(centerGroup()).not.toContainElement(screen.getByRole('status'));
  });

  it.each(['카카오 로그인', 'Apple로 로그인'])(
    '%s 을 누르면 남아 있던 액세스 토큰을 지운다',
    async (name) => {
      setAccessToken('previous-account');
      render(<LoginPanel isAppleLoginOpenOnWeb />);
      const link = screen.getByRole('link', { name });
      // jsdom 은 페이지 이동을 못 해 경고를 낸다 — 누른 뒤의 이동만 막는다
      link.addEventListener('click', (event) => event.preventDefault());

      await userEvent.click(link);

      expect(getAccessToken()).toBeNull();
    },
  );

  it('카카오톡에 갔다 돌아오면(셸이 APP_ACTIVE 를 보냄) 로그인 화면 대신 다음 화면과 같은 로딩을 보이고, 코드가 안 오면 잠시 뒤 · 뒤로 가기 캐시로 되살아나면 로그인 화면으로 돌아온다', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 ${toAppUserAgent('1.1.0')}`,
    );
    render(<LoginPanel isAppleLoginOpenOnWeb />);
    await userEvent.click(screen.getByRole('link', { name: '카카오 로그인' }));
    const loginLink = () =>
      screen.queryByRole('link', { name: '카카오 로그인' });
    // 셸이 웹뷰에서 부르는 것처럼 받는 쪽을 부른다
    const appBecomesActive = () =>
      act(() => {
        const receiver: unknown = Reflect.get(window, 'CheckOutBridge');
        if (typeof receiver !== 'object' || receiver === null)
          throw new Error('받는 쪽이 없다');
        Reflect.apply(Reflect.get(receiver, 'receive'), receiver, [
          '{"type":"APP_ACTIVE"}',
        ]);
      });

    vi.useFakeTimers();
    appBecomesActive();

    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    expect(loginLink()).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(3_000));
    expect(loginLink()).toBeInTheDocument();

    appBecomesActive();
    expect(loginLink()).not.toBeInTheDocument();
    vi.useRealTimers();
    restoreFromBackForwardCache();
    expect(
      await screen.findByRole('link', { name: '카카오 로그인' }),
    ).toBeInTheDocument();
  });

  it('카카오톡 로그인에서 코드를 받으면 로딩을 보인 채 둔다', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 ${toAppUserAgent('1.1.0')}`,
    );
    // 실제 순서 — 시작이 끝난 뒤(SDK 를 부른 뒤) 카카오톡에서 승인하면 코드가 온다
    let receiveCode: () => void = () => undefined;
    vi.mocked(startKakaoTalkLogin).mockImplementationOnce(
      (_next, onAuthorized) => {
        receiveCode = onAuthorized;
        return Promise.resolve();
      },
    );
    render(<LoginPanel isAppleLoginOpenOnWeb />);
    await userEvent.click(screen.getByRole('link', { name: '카카오 로그인' }));

    act(() => receiveCode());

    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
  });

  describe('앱에서 카카오톡 로그인을 시작하는 동안', () => {
    beforeEach(() => {
      vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
        `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 ${toAppUserAgent('1.1.0')}`,
      );
    });

    it('누르는 순간 로딩으로 덮어 카카오톡을 부른 뒤에도 두고, 3초 안에 안 나오면 걷는다', async () => {
      vi.useFakeTimers();
      let finishStart: () => void = () => undefined;
      vi.mocked(startKakaoTalkLogin).mockReturnValueOnce(
        new Promise((resolve) => {
          finishStart = resolve;
        }),
      );
      render(<LoginPanel isAppleLoginOpenOnWeb />);
      const group = centerGroup();

      fireEvent.click(screen.getByRole('link', { name: '카카오 로그인' }));
      expect(isCovered()).toBe(true);

      await act(async () => {
        finishStart();
        await vi.advanceTimersByTimeAsync(0);
      });
      act(() => vi.advanceTimersByTime(2_999));
      expect(isCovered()).toBe(true);

      act(() => vi.advanceTimersByTime(1));
      expect(isCovered()).toBe(false);
      // 그래픽을 지웠다 다시 그리면 진입 모션이 처음부터 돈다
      expect(centerGroup()).toBe(group);
    });

    it('시작하지 못하면 덮은 채 카카오 계정 화면으로 가고, 이동이 멈추면 10초 뒤 걷는다', async () => {
      vi.useFakeTimers();
      const assign = vi.fn();
      vi.stubGlobal('location', { ...window.location, assign });
      vi.mocked(startKakaoTalkLogin).mockRejectedValueOnce(new Error('SDK'));
      render(<LoginPanel isAppleLoginOpenOnWeb />);

      fireEvent.click(screen.getByRole('link', { name: '카카오 로그인' }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(assign).toHaveBeenCalledTimes(1);
      expect(isCovered()).toBe(true);

      act(() => vi.advanceTimersByTime(10_000));
      expect(isCovered()).toBe(false);
    });
  });

  describe('로그인 버튼을 눌러 떠날 때', () => {
    it.each(['카카오 로그인', 'Apple로 로그인'])(
      '%s 을 누르면 로그인 화면을 로딩으로 덮는다',
      (name) => {
        render(<LoginPanel isAppleLoginOpenOnWeb />);
        expect(isCovered()).toBe(false);

        pressLogin(name);

        expect(isCovered()).toBe(true);
      },
    );

    it.each(['카카오 로그인', 'Apple로 로그인'])(
      '%s 을 새 탭으로 열면 이 화면은 그대로 둔다',
      (name) => {
        render(<LoginPanel isAppleLoginOpenOnWeb />);

        pressLogin(name, { metaKey: true });

        expect(isCovered()).toBe(false);
      },
    );

    it('이동이 멈춰 화면에 남아 있으면 10초 뒤 로그인 화면으로 되돌린다', () => {
      vi.useFakeTimers();
      render(<LoginPanel isAppleLoginOpenOnWeb />);
      pressLogin('카카오 로그인');

      act(() => vi.advanceTimersByTime(9_999));
      expect(isCovered()).toBe(true);

      act(() => vi.advanceTimersByTime(1));
      expect(isCovered()).toBe(false);
    });
  });

  describe('뒤로 가기로 돌아왔을 때', () => {
    const replaceMock = vi.fn();

    beforeEach(() => {
      replaceMock.mockReset();
      vi.stubGlobal('location', { ...window.location, replace: replaceMock });
      searchParams.current = new URLSearchParams({ next: '/items' });
      vi.mocked(getMyInfo).mockResolvedValue(myInfo(false));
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

    it('뒤로 가기 캐시에서 되살아났고 로그인돼 있으면 로딩을 보이며 돌아갈 곳으로 기록을 바꿔 보낸다', async () => {
      vi.mocked(isSignedIn).mockResolvedValueOnce(true);
      render(<LoginPanel isAppleLoginOpenOnWeb />);

      restoreFromBackForwardCache();

      await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/items'));
      expect(isCovered()).toBe(true);
    });

    it('저장된 문서를 새로 그렸고 로그인돼 있으면 돌아갈 곳으로 보낸다', async () => {
      stubHistoryLoad();
      vi.mocked(isSignedIn).mockResolvedValueOnce(true);

      render(<LoginPanel isAppleLoginOpenOnWeb />);

      await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/items'));
      expect(isCovered()).toBe(true);
    });

    it('로그인하지 않고 돌아왔으면 로그인 화면을 보인다', async () => {
      stubHistoryLoad();
      vi.mocked(isSignedIn).mockResolvedValueOnce(false);

      render(<LoginPanel isAppleLoginOpenOnWeb />);

      await waitFor(() => expect(isCovered()).toBe(false));
      expect(replaceMock).not.toHaveBeenCalled();
    });

    it('가입 동의가 남은 채 돌아왔으면 로그인을 지우고 로그인 화면을 보인다', async () => {
      vi.mocked(isSignedIn).mockResolvedValueOnce(true);
      vi.mocked(getMyInfo).mockResolvedValue(myInfo(true));
      render(<LoginPanel isAppleLoginOpenOnWeb />);

      restoreFromBackForwardCache();
      expect(isCovered()).toBe(true);

      await waitFor(() => expect(isCovered()).toBe(false));
      expect(clearSession).toHaveBeenCalledTimes(1);
      expect(replaceMock).not.toHaveBeenCalled();
    });

    it('동의가 남았는지 모르면 로그인을 지우지 않고 돌아갈 곳으로 보낸다', async () => {
      vi.mocked(isSignedIn).mockResolvedValueOnce(true);
      vi.mocked(getMyInfo).mockRejectedValue(new Error('시간 초과'));
      render(<LoginPanel isAppleLoginOpenOnWeb />);

      restoreFromBackForwardCache();

      await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/items'));
      expect(clearSession).not.toHaveBeenCalled();
    });

    it('로그인하러 떠났다가 로그인하지 않고 돌아오면 덮은 것만 걷고, 그래픽은 처음부터 다시 그리지 않는다', async () => {
      render(<LoginPanel isAppleLoginOpenOnWeb />);
      const group = centerGroup();
      pressLogin('카카오 로그인');
      expect(isCovered()).toBe(true);

      restoreFromBackForwardCache();

      await waitFor(() => expect(isCovered()).toBe(false));
      expect(centerGroup()).toBe(group);
      expect(replaceMock).not.toHaveBeenCalled();
    });

    it('뒤로 가기로 온 것이 아니면 묻지 않는다', () => {
      render(<LoginPanel isAppleLoginOpenOnWeb />);

      expect(isSignedIn).not.toHaveBeenCalled();
    });
  });
});
