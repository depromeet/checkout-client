// 잡으려는 실패: 앱 웹뷰(새 셸)에서 링크로 가 버려 카카오톡 로그인이 안 열림, 브라우저 · 옛 앱에서 링크를 막아 로그인을 못 함,
// 로그인 뒤 갈 곳이 카카오톡 로그인에 안 실림, 시작하는 사이 또 눌러 두 번 시작함(state 쿠키를 덮어써 앞 흐름이 거절됨)
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { toAppUserAgent } from '@checkout/shared';

import { KakaoLoginButton } from '@/features/auth/components/KakaoLoginButton';
import { startKakaoTalkLogin } from '@/features/auth/kakao-talk-login';

// 카카오 SDK 를 불러와 카카오톡을 여는 외부 경계 — 불렀는지만 본다
vi.mock('@/features/auth/kakao-talk-login', () => ({
  startKakaoTalkLogin: vi.fn(() => Promise.resolve()),
}));

const IOS_WEBVIEW =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';

function useUserAgent(userAgent: string) {
  vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(userAgent);
}

/** 눌렀을 때 링크 이동이 그대로 일어나는가 — jsdom 은 이동을 못 하니 기본 동작이 막혔는지로 본다 */
function clickNavigates(link: HTMLElement) {
  // React 핸들러(뿌리에서 받음)가 돈 뒤에 읽으려고 문서에서 받는다. 막히지 않은 이동은 jsdom 이 경고를 내므로 읽은 뒤 막는다
  let prevented = false;
  document.addEventListener(
    'click',
    (event) => {
      prevented = event.defaultPrevented;
      event.preventDefault();
    },
    { once: true },
  );
  fireEvent.click(link);
  return !prevented;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.mocked(startKakaoTalkLogin).mockClear();
});

describe('KakaoLoginButton', () => {
  it('카카오톡 로그인을 시작하지 못하면 떠난다고 알리고 카카오 계정 화면으로 간다', async () => {
    useUserAgent(`${IOS_WEBVIEW} ${toAppUserAgent('1.1.0')}`);
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    vi.mocked(startKakaoTalkLogin).mockRejectedValueOnce(new Error('SDK'));
    const handleLeave = vi.fn();
    render(
      <KakaoLoginButton
        next="/items"
        onLeave={handleLeave}
        onPrepare={() => undefined}
        onStart={() => undefined}
        onStartFail={() => undefined}
        onAuthorized={() => undefined}
      />,
    );

    clickNavigates(screen.getByRole('link', { name: '카카오 로그인' }));

    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith('/auth/kakao/login?next=%2Fitems'),
    );
    expect(handleLeave).toHaveBeenCalledTimes(1);
  });

  it('앱 웹뷰(새 셸)에서는 링크로 가지 않고 갈 곳을 실어 카카오톡 로그인을 시작한다', () => {
    useUserAgent(`${IOS_WEBVIEW} ${toAppUserAgent('1.1.0')}`);
    render(
      <KakaoLoginButton
        next="/items"
        onLeave={() => undefined}
        onPrepare={() => undefined}
        onStart={() => undefined}
        onStartFail={() => undefined}
        onAuthorized={() => undefined}
      />,
    );

    expect(
      clickNavigates(screen.getByRole('link', { name: '카카오 로그인' })),
    ).toBe(false);
    expect(startKakaoTalkLogin).toHaveBeenCalledWith(
      '/items',
      expect.any(Function),
    );
  });

  it('시작하는 사이 또 눌러도 한 번만 시작한다', () => {
    useUserAgent(`${IOS_WEBVIEW} ${toAppUserAgent('1.1.0')}`);
    vi.mocked(startKakaoTalkLogin).mockReturnValueOnce(new Promise(() => {}));
    render(
      <KakaoLoginButton
        next="/items"
        onLeave={() => undefined}
        onPrepare={() => undefined}
        onStart={() => undefined}
        onStartFail={() => undefined}
        onAuthorized={() => undefined}
      />,
    );
    const link = screen.getByRole('link', { name: '카카오 로그인' });

    clickNavigates(link);
    clickNavigates(link);

    expect(startKakaoTalkLogin).toHaveBeenCalledTimes(1);
  });

  it('옛 앱 · 브라우저에서는 링크 그대로 카카오 계정 화면으로 간다', () => {
    useUserAgent(`${IOS_WEBVIEW} ${toAppUserAgent('1.0.0')}`);
    render(
      <KakaoLoginButton
        next="/items"
        onLeave={() => undefined}
        onPrepare={() => undefined}
        onStart={() => undefined}
        onStartFail={() => undefined}
        onAuthorized={() => undefined}
      />,
    );
    const link = screen.getByRole('link', { name: '카카오 로그인' });

    expect(link).toHaveAttribute('href', '/auth/kakao/login?next=%2Fitems');
    expect(clickNavigates(link)).toBe(true);
    expect(startKakaoTalkLogin).not.toHaveBeenCalled();
  });
});
