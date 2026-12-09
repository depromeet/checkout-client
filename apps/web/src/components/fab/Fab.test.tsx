// 잡으려는 실패: 아이콘만 있는 FAB 이 이름 없이 그려지거나(C-42), 폼 안에서 제출 버튼으로 동작하는 것
import type { FormEvent } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Fab } from '@/components/fab/Fab';

describe('Fab', () => {
  it('Icon 은 aria-label 을 이름으로 갖고, 눌러도 감싼 폼을 제출하지 않는다', async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Fab variant="icon" aria-label="최신 메시지" onClick={onClick} />
      </form>,
    );

    await userEvent.click(screen.getByRole('button', { name: '최신 메시지' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('Extended 는 글자를 이름으로 갖는다', () => {
    render(<Fab variant="extended">최신 메시지</Fab>);

    expect(
      screen.getByRole('button', { name: '최신 메시지' }),
    ).toBeInTheDocument();
  });
});
