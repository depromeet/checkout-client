// 잡으려는 실패: 없는 주소에서 영어 기본 404 만 보여 앱으로 돌아갈 길이 없는 것, 로그인 안 한 사람에게 하단 탭이 보이는 것(#232)
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { NotFoundScreen } from '@/features/navigation/components/NotFoundScreen';
import { ROUTES } from '@/lib/routes';

vi.mock('next/navigation', () => ({
  usePathname: () => '/nope',
  useRouter: () => ({}),
}));

describe('NotFoundScreen', () => {
  it('찾을 수 없다고 알리고 첫 화면으로 가는 링크를 준다', () => {
    render(<NotFoundScreen showTabs={false} />);

    expect(
      screen.getByRole('heading', { name: '페이지를 찾을 수 없어요.' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: '홈으로 가기' })).toHaveAttribute(
      'href',
      ROUTES.home,
    );
  });

  it('로그인됨이면 켜진 탭 없는 하단 탭을 두고, 아니면 두지 않는다', () => {
    const { rerender } = render(<NotFoundScreen showTabs />);
    const tabs = screen.getByRole('navigation', { name: '하단 탭' });
    expect(within(tabs).queryByRole('link', { current: 'page' })).toBeNull();

    rerender(<NotFoundScreen showTabs={false} />);
    expect(screen.queryByRole('navigation', { name: '하단 탭' })).toBeNull();
  });
});
