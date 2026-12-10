// 잡으려는 실패: 마이페이지 메뉴가 엉뚱한 화면으로 가거나 시안 순서가 바뀌는 것,
// 고객센터 · 문의 폼이 이 화면을 대신하거나 이 화면을 붙잡는 것(C-53)
// 로그아웃 줄(확인 창 · 로그아웃 · 실패 알림)은 LogoutMenuItem 시험이 본다
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MypageMenu } from '@/features/mypage/components/MypageMenu';

describe('MypageMenu', () => {
  it('시안 순서대로 각 화면에 연결한다', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MypageMenu />
      </QueryClientProvider>,
    );

    const links = screen.getAllByRole('link');
    expect(
      links.map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['계정 정보', '/mypage/account'],
      ['개인정보 및 데이터 관리', '/mypage/privacy'],
      ['서비스 이용약관', '/terms'],
      ['개인정보 처리방침', '/privacy-policy'],
      [
        '고객센터 · 문의',
        'https://docs.google.com/forms/d/e/1FAIpQLSd-GsQ6iuzkojZ6v4ZYbqevfUgw2T2V8Vy727RV9Ch9dEDdqQ/viewform',
      ],
      ['회원탈퇴', '/mypage/withdraw'],
    ]);
  });

  it('고객센터 · 문의는 새 탭으로 열고 이 화면을 넘기지 않는다', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MypageMenu />
      </QueryClientProvider>,
    );

    const link = screen.getByRole('link', { name: '고객센터 · 문의' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
