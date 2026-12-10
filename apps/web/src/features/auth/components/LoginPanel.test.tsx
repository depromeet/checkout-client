// 잡으려는 실패: 로그인 실패가 화면에 안 보임, 로그인 뒤 돌아갈 곳이 카카오 로그인 주소에 안 실림,
// 앞 계정의 액세스 토큰이 남아 새 로그인 뒤에도 쓰임
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LoginPanel } from '@/features/auth/components/LoginPanel';
import { getAccessToken, setAccessToken } from '@/lib/api/access-token';

const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParams.current,
}));

afterEach(() => {
  searchParams.current = new URLSearchParams();
  window.localStorage.clear();
});

describe('LoginPanel', () => {
  it('카카오 로그인 링크에 돌아갈 곳을 싣는다', () => {
    searchParams.current = new URLSearchParams({ next: '/items?tab=1' });

    render(<LoginPanel />);

    expect(screen.getByRole('link', { name: '카카오 로그인' })).toHaveAttribute(
      'href',
      '/auth/kakao/login?next=%2Fitems%3Ftab%3D1',
    );
  });

  it('로그인이 실패해 돌아오면 서버 문구로 알린다', () => {
    searchParams.current = new URLSearchParams({
      error: 'AUTH_OAUTH_UNAVAILABLE',
    });

    render(<LoginPanel />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      '로그인 서비스에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
    );
  });

  it('모르는 error 값은 보이지 않는다', () => {
    searchParams.current = new URLSearchParams({ error: '<script>' });

    render(<LoginPanel />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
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
