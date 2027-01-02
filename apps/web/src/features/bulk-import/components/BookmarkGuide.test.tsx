// 잡으려는 실패: 처음에 크롬이 아닌 가이드가 나오는 것, 브라우저를 바꿨는데 내용이 그대로거나 첫 단계로 돌아가지 않는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { BookmarkGuide } from '@/features/bulk-import/components/BookmarkGuide';
import { ExportFileProvider } from '@/features/bulk-import/components/ExportFileProvider';

// jsdom 에는 Next 라우터가 없다
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

it('크롬부터 보이고, 네이버웨일로 바꾸면 그 내용을 첫 단계부터 보여 준다', async () => {
  render(<BookmarkGuide />, { wrapper: ExportFileProvider });
  expect(screen.getByRole('button', { name: '크롬' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(
    screen.getByText(/북마크 및 목록 › 북마크 관리자/),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: '다음' }));
  expect(screen.getByText(/^3단계 중 2단계/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: '네이버웨일' }));
  expect(screen.getByText(/^3단계 중 1단계/)).toBeInTheDocument();
  expect(screen.getByText(/‘북마크 › 북마크 관리자’/)).toBeInTheDocument();
  expect(
    screen.queryByText(/북마크 및 목록 › 북마크 관리자/),
  ).not.toBeInTheDocument();
});
