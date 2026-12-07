// 잡으려는 실패: 글자 수 카운터가 입력을 따라가지 않거나 최대 수를 넘겨 입력되는 것, 레이블 · 아래 줄 버튼이 입력 칸과 끊기는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TextArea } from '@/components/text-area/TextArea';

describe('TextArea', () => {
  it('입력할 때마다 카운터가 바뀌고, 최대 수에서 더 들어가지 않는다', async () => {
    render(<TextArea label="레이블" showCounter maxLength={5} />);

    const input = screen.getByRole('textbox', { name: '레이블' });
    expect(screen.getByText('0/5')).toBeInTheDocument();
    await userEvent.type(input, '첫 줄{enter}둘째 줄');
    expect(input).toHaveValue('첫 줄\n둘');
    expect(screen.getByText('5/5')).toBeInTheDocument();
  });

  it('값을 쓰는 쪽이 들고 있으면 그 길이로 센다', () => {
    render(
      <TextArea
        aria-label="메모"
        showCounter
        maxLength={200}
        value="입력한 내용"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText('6/200')).toBeInTheDocument();
  });

  it('아래 줄 오른쪽 버튼이 그대로 동작한다', async () => {
    const onSend = vi.fn();
    render(
      <TextArea
        aria-label="질문"
        trailing={
          <button type="button" onClick={onSend}>
            보내기
          </button>
        }
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: '보내기' }));
    expect(onSend).toHaveBeenCalledOnce();
  });
});
