// 잡으려는 실패: 빈 칸 · 공백만으로 보내지는 것, 500자 한도가 막히지 않거나 안내가 뜨지 않는 것, 꺼진 입력창에서 보내지는 것,
// 전송만 끈 입력창에서 글을 쓰지 못하거나 보내지는 것, 안내 문구가 빈 칸에 안 보이거나 글을 써도 남는 것
import { useState } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ChatInput } from '@/components/chat-input/ChatInput';

function ChatInputWithState({
  initialValue = '',
  disabled = false,
  sendDisabled = false,
  onSend,
}: {
  initialValue?: string;
  disabled?: boolean;
  sendDisabled?: boolean;
  onSend: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <ChatInput
      aria-label="메시지"
      sendLabel="보내기"
      placeholder="하려는 일을 적어 주세요"
      value={value}
      disabled={disabled}
      sendDisabled={sendDisabled}
      onChange={(event) => setValue(event.target.value)}
      onSend={onSend}
    />
  );
}

describe('ChatInput', () => {
  it('공백 아닌 내용이 있을 때만 전송 버튼이 켜지고, 누르면 onSend 를 부른다', async () => {
    const onSend = vi.fn();
    render(<ChatInputWithState onSend={onSend} />);

    const input = screen.getByRole('textbox', { name: '메시지' });
    const send = screen.getByRole('button', { name: '보내기' });
    expect(send).toBeDisabled();

    await userEvent.type(input, '   ');
    expect(send).toBeDisabled();

    await userEvent.type(input, '여행');
    expect(send).toBeEnabled();
    await userEvent.click(send);
    expect(onSend).toHaveBeenCalledOnce();
  });

  it('500자에서 더 들어가지 않고 입력창 위에 한도 안내가 뜬다', async () => {
    render(
      <ChatInputWithState initialValue={'가'.repeat(499)} onSend={vi.fn()} />,
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    const input = screen.getByRole('textbox', { name: '메시지' });
    await userEvent.type(input, '나다');

    expect(input).toHaveValue(`${'가'.repeat(499)}나`);
    expect(screen.getByRole('status')).toHaveTextContent(
      '500자까지 입력할 수 있어요',
    );
  });

  it('꺼져 있으면 내용이 있어도 보낼 수 없다', () => {
    render(
      <ChatInputWithState initialValue="여행" disabled onSend={vi.fn()} />,
    );

    expect(screen.getByRole('textbox', { name: '메시지' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '보내기' })).toBeDisabled();
  });

  it('전송만 끄면 글은 쓸 수 있고 전송 버튼은 켜지지 않는다', async () => {
    render(<ChatInputWithState sendDisabled onSend={vi.fn()} />);

    const input = screen.getByRole('textbox', { name: '메시지' });
    expect(input).toBeEnabled();
    await userEvent.type(input, '여행');

    expect(input).toHaveValue('여행');
    expect(screen.getByRole('button', { name: '보내기' })).toBeDisabled();
  });

  it('빈 칸에는 안내 문구가 보이고, 글을 쓰면 사라진다', async () => {
    render(<ChatInputWithState onSend={vi.fn()} />);

    expect(screen.getByText('하려는 일을 적어 주세요')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: '메시지' }), '여');
    expect(
      screen.queryByText('하려는 일을 적어 주세요'),
    ).not.toBeInTheDocument();
  });
});
