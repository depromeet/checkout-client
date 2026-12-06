// 잡으려는 실패: 선택 상태(aria-pressed)가 화면 낭독기에 닿지 않거나, 칩이 폼 안에서 제출 버튼으로 동작하는 것
import { useState } from 'react';
import type { FormEvent } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Chip } from '@/components/chip/Chip';

function ToggleChip() {
  const [isSelected, setIsSelected] = useState(false);
  return (
    <Chip
      variant="outlined"
      size="medium"
      aria-pressed={isSelected}
      onClick={() => setIsSelected((prev) => !prev)}
    >
      칩
    </Chip>
  );
}

describe('Chip', () => {
  it('누를 때마다 선택 상태가 aria-pressed 로 바뀐다', async () => {
    render(<ToggleChip />);

    const chip = screen.getByRole('button', { name: '칩' });
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'false');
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
