// 잡으려는 실패: 선택 상태(aria-pressed)가 화면 낭독기에 닿지 않거나, 칩이 폼 안에서 제출 버튼으로 동작하는 것
import type { FormEvent } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Chip } from '@/components/chip/Chip';

describe('Chip', () => {
  it('누르면 onClick 을 부르고, 부모가 바꾼 선택 상태를 aria-pressed 로 알린다', async () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Chip
        variant="outlined"
        size="medium"
        aria-pressed={false}
        onClick={onClick}
      >
        칩
      </Chip>,
    );

    const chip = screen.getByRole('button', { name: '칩' });
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(chip);
    expect(onClick).toHaveBeenCalledOnce();

    rerender(
      <Chip variant="outlined" size="medium" aria-pressed onClick={onClick}>
        칩
      </Chip>,
    );
    expect(chip).toHaveAttribute('aria-pressed', 'true');
  });

  it('눌러도 감싼 폼을 제출하지 않는다', async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Chip variant="filled" size="small">
          칩
        </Chip>
      </form>,
    );

    await userEvent.click(screen.getByRole('button', { name: '칩' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
