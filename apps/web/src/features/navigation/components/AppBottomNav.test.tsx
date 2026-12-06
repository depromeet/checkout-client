// 잡으려는 실패: 탭이 빠지거나 순서가 바뀌는 것, 지금 탭 표시(aria-current)가 엉뚱한 탭에 붙는 것,
// 탭 아래 화면(상세) · 탭이 아닌 화면에 하단 탭이 보이는 것
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppBottomNav } from '@/features/navigation/components/AppBottomNav';

const usePathname = vi.fn<() => string>();

vi.mock('next/navigation', () => ({ usePathname: () => usePathname() }));

beforeEach(() => {
  usePathname.mockReturnValue('/chat');
});

describe('AppBottomNav', () => {
  it('컬렉션 · 챗봇 · 가져오기 순서로 각 탭 주소에 연결한다', () => {
    render(<AppBottomNav />);

    const links = screen.getAllByRole('link');
    expect(
      links.map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['컬렉션', '/collection'],
      ['챗봇', '/chat'],
      ['가져오기', '/import'],
    ]);
  });

  it('지금 탭에만 지금 탭 표시를 단다', () => {
    usePathname.mockReturnValue('/collection');
    render(<AppBottomNav />);

    expect(screen.getByRole('link', { name: '컬렉션' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: '챗봇' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByRole('link', { name: '가져오기' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it.each(['/collection/3', '/mypage', '/login', '/chatting'])(
    '탭 첫 화면이 아니면(%s) 그리지 않는다',
    (pathname) => {
      usePathname.mockReturnValue(pathname);
      render(<AppBottomNav />);

      expect(
        screen.queryByRole('navigation', { name: '하단 탭' }),
      ).not.toBeInTheDocument();
    },
  );
});
