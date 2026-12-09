// 잡으려는 실패: 버튼이 폼 안에서 제출 버튼으로 동작하거나, 받은 버튼 속성(disabled · type)을 버리는 것(C-58)
import type { FormEvent } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/components/button/Button';

describe('Button', () => {
  it('글자를 이름으로 갖고, 눌러도 감싼 폼을 제출하지 않는다', async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button variant="primary" size="large" onClick={onClick}>
          탈퇴하기
        </Button>
      </form>,
    );

    await userEvent.click(screen.getByRole('button', { name: '탈퇴하기' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('type="submit" 을 주면 감싼 폼을 제출한다', async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button variant="primary" size="large" type="submit">
          저장하기
        </Button>
      </form>,
    );

    await userEvent.click(screen.getByRole('button', { name: '저장하기' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('꺼지면 눌러도 동작하지 않는다', async () => {
    const onClick = vi.fn();
    render(
      <Button variant="text" size="medium" onClick={onClick} disabled>
        취소
      </Button>,
    );

    const button = screen.getByRole('button', { name: '취소' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});
