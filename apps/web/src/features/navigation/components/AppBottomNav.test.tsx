// 잡으려는 실패: 탭이 빠지거나 순서가 바뀌는 것, 지금 탭 표시(aria-current)가 엉뚱한 탭에 붙는 것
// 앱에서 탭을 옮길 때 방문 기록을 다루는 법은 useAppTabNavigation.test 가 본다
// 어느 화면에서 보일지는 utils.test(`toActiveTab`)가 본다
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AppBottomNav } from '@/features/navigation/components/AppBottomNav';

vi.mock('next/navigation', () => ({
  usePathname: () => '/chat',
  useRouter: () => ({}),
}));

describe('AppBottomNav', () => {
  it('컬렉션 · 챗봇 · 마이페이지 순서로 각 탭 주소에 연결한다', () => {
    render(<AppBottomNav activeTab="/chat" />);

    const links = screen.getAllByRole('link');
    expect(
      // 칸에 글자가 없어 탭 이름은 aria-label 로 본다
      links.map((link) => [
        link.getAttribute('aria-label'),
        link.getAttribute('href'),
      ]),
    ).toEqual([
      ['컬렉션', '/collection'],
      ['챗봇', '/chat'],
      ['마이페이지', '/mypage'],
    ]);
  });

  it('지금 탭에만 지금 탭 표시를 단다', () => {
    render(<AppBottomNav activeTab="/collection" />);

    expect(screen.getByRole('link', { name: '컬렉션' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: '챗봇' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(
      screen.getByRole('link', { name: '마이페이지' }),
    ).not.toHaveAttribute('aria-current');
  });
});
