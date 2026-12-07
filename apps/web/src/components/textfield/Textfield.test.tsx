// 잡으려는 실패: 입력 칸이 이름 없이 그려지거나(C-43), 받은 입력 속성을 버리거나, 오른쪽 칸(trailing)이 빠지는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { IconButton } from '@/components/icon-button/IconButton';
import { SendFillIcon } from '@/components/icons/SendFillIcon';
import { Textfield } from '@/components/textfield/Textfield';

describe('Textfield', () => {
  it('aria-label 을 이름으로 갖고, 입력과 오른쪽 버튼이 그대로 동작한다', async () => {
    const onChange = vi.fn();
    render(
      <Textfield
        aria-label="질문"
        placeholder="하려는 일이나 기억나는 단서를 적어 주세요"
        onChange={onChange}
        trailing={
          <IconButton
            variant="solid"
            size="small"
            icon={SendFillIcon}
            aria-label="보내기"
          />
        }
      />,
    );

    await userEvent.type(screen.getByRole('textbox', { name: '질문' }), '여행');
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: '보내기' })).toBeInTheDocument();
  });
});
