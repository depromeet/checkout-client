// 잡으려는 실패: 보이는 라벨이 없는 여러 줄 입력 칸이 화면 낭독기에 이름 없이 읽히는 것, 아래 줄 슬롯이 입력을 막거나 동작하지 않는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Textarea } from '@/components/textarea/Textarea';

describe('Textarea', () => {
  it('aria-label 로 이름이 붙고, 입력과 아래 줄 버튼이 그대로 동작한다', async () => {
    const onSend = vi.fn();
    render(
      <Textarea
        aria-label="질문"
        counter={<span>0/500</span>}
        send={
          <button type="button" onClick={onSend}>
            보내기
          </button>
        }
      />,
    );

    const input = screen.getByRole('textbox', { name: '질문' });
    await userEvent.type(input, '첫 줄{enter}둘째 줄');
    expect(input).toHaveValue('첫 줄\n둘째 줄');
    expect(screen.getByText('0/500')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '보내기' }));
    expect(onSend).toHaveBeenCalledOnce();
  });
});
