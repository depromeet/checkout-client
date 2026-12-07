// 잡으려는 실패: 토스트가 화면 낭독기에 알려지지 않는 것(C-43 aria-live), 스낵바 액션 글자가 눌리지 않는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Toast } from '@/components/toast/Toast';

describe('Toast', () => {
  it('글자를 status 로 알린다', () => {
    render(
      <Toast variant="toast" status="positive">
        로그아웃했어요.
      </Toast>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('로그아웃했어요.');
  });

  it('스낵바는 오른쪽 액션 글자를 눌러 동작을 부른다', async () => {
    const onAction = vi.fn();
    render(
      <Toast
        variant="snackbar"
        status="default"
        actionLabel="실행취소"
        onAction={onAction}
      >
        메시지
      </Toast>,
    );

    await userEvent.click(screen.getByRole('button', { name: '실행취소' }));
    expect(onAction).toHaveBeenCalledOnce();
  });
});
