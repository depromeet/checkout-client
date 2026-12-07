// 잡으려는 실패: 레이블 · 도움말이 입력 칸과 이어지지 않아 화면 낭독기가 읽지 못하는 것(C-43), 오류 상태가 화면 낭독기에 닿지 않는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TextField } from '@/components/text-field/TextField';

describe('TextField', () => {
  it('레이블을 이름으로, 도움말을 설명으로 갖고 입력이 그대로 동작한다', async () => {
    const onChange = vi.fn();
    render(
      <TextField
        label="레이블"
        helper="도움말을 입력해주세요"
        onChange={onChange}
      />,
    );

    const input = screen.getByRole('textbox', { name: '레이블' });
    expect(input).toHaveAccessibleDescription('도움말을 입력해주세요');
    await userEvent.type(input, '여행');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('보이는 레이블이 없으면 aria-label 을 이름으로 갖는다', () => {
    render(<TextField aria-label="링크" />);

    expect(screen.getByRole('textbox', { name: '링크' })).toBeInTheDocument();
  });

  it('aria-invalid 를 주면 오류 상태와 오류 메시지가 함께 읽힌다', () => {
    render(
      <TextField
        label="레이블"
        aria-invalid
        helper="오류 메시지를 입력해주세요"
      />,
    );

    const input = screen.getByRole('textbox', { name: '레이블' });
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('오류 메시지를 입력해주세요');
  });
});
