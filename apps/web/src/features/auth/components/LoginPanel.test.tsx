// 잡으려는 실패: 로그인 실패가 화면에 안 보임, 로그인 뒤 돌아갈 곳이 카카오 로그인 주소에 안 실림,
// 앞 계정의 액세스 토큰이 남아 새 로그인 뒤에도 쓰임, 실패 안내가 닫히지 않음,
// 주소에 error 가 남아 새로고침 · 뒤로 가기에 다시 뜸 · 지우며 next 까지 지움 · 방문 기록을 쌓음,
// 실패 안내가 가운데 묶음에 끼어 그래픽 · 버튼 자리를 밀어냄(#247)
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LoginPanel } from '@/features/auth/components/LoginPanel';
import { getAccessToken, setAccessToken } from '@/lib/api/access-token';

const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));
const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => searchParams.current,
}));

afterEach(() => {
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

describe('LoginPanel', () => {
  it('카카오 로그인 링크에 돌아갈 곳을 싣는다', () => {
    searchParams.current = new URLSearchParams({ next: '/items?tab=1' });

    render(<LoginPanel />);

    expect(screen.getByRole('link', { name: '카카오 로그인' })).toHaveAttribute(
      'href',
      '/auth/kakao/login?next=%2Fitems%3Ftab%3D1',
    );
  });

  it.each([
    ['AUTH_INVALID_OAUTH_CODE', '로그인하지 못했어요. 다시 로그인해 주세요.'],
    [
      'AUTH_OAUTH_UNAVAILABLE',
      '카카오에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
    ],
    ['AUTH_REDIRECT_URI_NOT_ALLOWED', '로그인하지 못했어요.'],
  ])('로그인이 %s 로 실패해 돌아오면 토스트로 알린다', (error, message) => {
    searchParams.current = new URLSearchParams({ error });

    render(<LoginPanel />);

    expect(screen.getByRole('status')).toHaveTextContent(message);
  });

  it('실패 토스트는 3초 뒤 닫힌다', () => {
    vi.useFakeTimers();
    searchParams.current = new URLSearchParams({
      error: 'AUTH_OAUTH_UNAVAILABLE',
    });
    render(<LoginPanel />);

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

    render(<LoginPanel />);

    expect(router.replace).toHaveBeenCalledWith('/login?next=%2Fitems', {
      scroll: false,
    });
    expect(router.push).not.toHaveBeenCalled();
  });

  it('error 가 없으면 주소를 건드리지 않는다', () => {
    searchParams.current = new URLSearchParams({ next: '/items' });

    render(<LoginPanel />);

    expect(router.replace).not.toHaveBeenCalled();
  });

  it('모르는 error 값은 띄우지 않는다', () => {
    searchParams.current = new URLSearchParams({ error: '<script>' });

    render(<LoginPanel />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('실패해도 그래픽 · 버튼 묶음은 오류 없을 때와 같다', () => {
    const { unmount } = render(<LoginPanel />);
    const withoutError = centerGroup().outerHTML;
    unmount();

    searchParams.current = new URLSearchParams({
      error: 'AUTH_OAUTH_UNAVAILABLE',
    });
    render(<LoginPanel />);

    expect(centerGroup().outerHTML).toBe(withoutError);
    expect(centerGroup()).not.toContainElement(screen.getByRole('status'));
  });

  it('로그인을 누르면 남아 있던 액세스 토큰을 지운다', async () => {
    setAccessToken('previous-account');
    render(<LoginPanel />);
    const link = screen.getByRole('link', { name: '카카오 로그인' });
    // jsdom 은 페이지 이동을 못 해 경고를 낸다 — 누른 뒤의 이동만 막는다
    link.addEventListener('click', (event) => event.preventDefault());

    await userEvent.click(link);

    expect(getAccessToken()).toBeNull();
  });
});
