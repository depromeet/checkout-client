// 잡으려는 실패: 스위치가 체크박스로 읽히거나(role), 눌러도 켜짐이 바뀌지 않는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Switch } from '@/components/switch/Switch';

describe('Switch', () => {
  it('스위치로 읽히고, 누르면 켜짐이 바뀌어 onChange 로 알린다', async () => {
    const handleChange = vi.fn();
    render(<Switch size="medium" aria-label="알림" onChange={handleChange} />);

    const toggle = screen.getByRole('switch', { name: '알림' });
    expect(toggle).not.toBeChecked();

    await userEvent.click(toggle);

    expect(toggle).toBeChecked();
    expect(handleChange).toHaveBeenCalledTimes(1);
  });
});
