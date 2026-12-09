// 잡으려는 실패: 완료 화면에 왼쪽 위 뒤로가기가 보이는 것, [처음으로] · 기기 뒤로가기가 로그인 화면으로 가지 않는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WithdrawDone } from '@/features/mypage/components/WithdrawDone';

const replaceMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('location', { ...window.location, replace: replaceMock });
});

afterEach(() => {
  vi.unstubAllGlobals();
  replaceMock.mockReset();
});

describe('WithdrawDone', () => {
  it('제목만 있는 머리를 두고, [처음으로]는 로그인 화면으로 간다', async () => {
    render(<WithdrawDone />);

    expect(
      screen.getByRole('heading', { name: '회원 탈퇴가 완료됐어요!' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: '회원탈퇴' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '뒤로 가기' }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '처음으로' }));
    expect(replaceMock).toHaveBeenCalledWith('/login');
  });

  it('기기 뒤로가기를 누르면 로그인 화면으로 간다', () => {
    render(<WithdrawDone />);

    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(replaceMock).toHaveBeenCalledWith('/login');
  });
});
