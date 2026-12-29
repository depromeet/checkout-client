// 잡으려는 실패: 폼 안에서 제출 버튼으로 동작하는 것, 글자가 버튼 이름으로 읽히지 않는 것(C-42)
import type { FormEvent } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { FabAction } from '@/components/fab-action/FabAction';

describe('FabAction', () => {
  it('글자를 이름으로 갖고, 눌러도 감싼 폼을 제출하지 않는다', async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <FabAction onClick={onClick}>링크로 담기</FabAction>
      </form>,
    );

    await userEvent.click(screen.getByRole('button', { name: '링크로 담기' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
