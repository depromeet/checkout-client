// 잡으려는 실패: 로그아웃 확인 창의 안내 문구가 창 설명으로 읽히지 않거나, 로그아웃이 실패했는데 창 안에 실패 문구가 뜨지 않는 것
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LogoutMenuItem } from '@/features/mypage/components/LogoutMenuItem';
import { ApiError } from '@/lib/api/api-error';
import { logout } from '@/lib/api/session';

// 로그아웃 요청 · 페이지 이동은 session 이 맡는다 — 여기서는 실패를 돌려받았을 때 창이 그것을 보여 주는지만 본다(C-35)
vi.mock('@/lib/api/session', () => ({ logout: vi.fn() }));

// jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다(공용 Dialog 테스트와 같음)
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
});

describe('LogoutMenuItem', () => {
  it('로그아웃 실패 문구를 확인 창 안에 알림으로 띄운다', async () => {
    const user = userEvent.setup();
    vi.mocked(logout).mockRejectedValueOnce(
      new ApiError({
        kind: 'network',
        message: '서버에 연결하지 못했어요.',
        url: '/api/v1/auth/logout',
        status: null,
        code: null,
      }),
    );
    render(<LogoutMenuItem />);

    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    const dialog = screen.getByRole('dialog', { name: '로그아웃할까요?' });
    expect(dialog).toHaveAccessibleDescription(
      '다시 로그인하면 저장한 정보와 대화를 그대로 볼 수 있어요.',
    );

    await user.click(within(dialog).getByRole('button', { name: '로그아웃' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      '서버에 연결하지 못했어요.',
    );
  });
});
