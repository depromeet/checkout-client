// 잡으려는 실패: 링크처럼 보이는 동작이 카드 안 폼을 제출하거나, 꺼졌는데도 눌리는 것(C-58)
import type { FormEvent } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TextAction } from '@/components/text-action/TextAction';

describe('TextAction', () => {
  it('버튼으로 읽히고, 눌러도 감싼 폼을 제출하지 않는다', async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <TextAction size="small" onClick={onClick}>
          다시 정리
        </TextAction>
      </form>,
    );

    await userEvent.click(screen.getByRole('button', { name: '다시 정리' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('disabled 면 눌러도 동작하지 않는다', async () => {
    const onClick = vi.fn();
    render(
      <TextAction size="small" disabled onClick={onClick}>
        다시 정리
      </TextAction>,
    );

    await userEvent.click(screen.getByRole('button', { name: '다시 정리' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});
