// 잡으려는 실패: 글자 수 카운터가 입력을 따라가지 않거나 쓰는 쪽이 센 수를 무시하거나 최대 수를 넘겨 입력되는 것, 레이블 · 아래 줄 버튼이 입력 칸과 끊기는 것,
// 줄이 늘 때 글자 수 · 버튼이 키보드 밑으로 들어가는 것(#453), 쓰는 쪽이 ref 를 넘기면 자동 높이가 꺼지는 것, 숨긴 채 처음 그려지면 높이 0 이 적혀 보이게 된 뒤에도 칸이 사라지는 것(#140)
import { createRef } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TextArea } from '@/components/text-area/TextArea';

describe('TextArea', () => {
  const scrollIntoView = vi.fn();
  beforeEach(() => {
    scrollIntoView.mockReset();
    // jsdom 에는 없다
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  it('입력할 때마다 카운터가 바뀌고, 최대 수가 되면 더 입력되지 않는다', async () => {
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

  it('쓰는 쪽이 센 수를 넘기면 입력 길이 대신 그 수를 보인다', () => {
    render(
      <TextArea
        aria-label="메모"
        showCounter
        maxLength={200}
        count={3}
        value="  메모  "
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText('3/200')).toBeInTheDocument();
  });

  it('쓰는 쪽이 ref 를 넘겨도 그 ref 에 입력 칸이 걸리고, 높이 맞추기가 그대로 돈다', async () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<TextArea aria-label="메모" ref={ref} />);

    const input = screen.getByRole('textbox', { name: '메모' });
    expect(ref.current).toBe(input);
    // jsdom 은 레이아웃이 없어 scrollHeight 가 늘 0 — 그려진 칸처럼 내용 높이를 심는다
    Object.defineProperty(input, 'scrollHeight', { value: 48 });
    await userEvent.type(input, '메모');
    // 안쪽 ref 가 빠지면 높이를 적지 못해 비어 있다
    expect(input.style.height).toBe('48px');
  });

  it('줄이 늘 때만 글자 수 · 버튼까지 보이게 칸 전체를 맞춘다', async () => {
    render(<TextArea aria-label="메모" showCounter maxLength={200} />);
    const input = screen.getByRole('textbox', { name: '메모' });
    let scrollHeight = 24;
    Object.defineProperty(input, 'scrollHeight', { get: () => scrollHeight });
    await userEvent.type(input, '첫');
    scrollIntoView.mockClear();

    await userEvent.type(input, ' 줄');
    expect(scrollIntoView).not.toHaveBeenCalled();

    scrollHeight = 48;
    await userEvent.type(input, '{enter}');
    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({
      block: 'nearest',
    });
    expect(scrollIntoView.mock.contexts[0]).toContainElement(
      screen.getByText('4/200'),
    );
    scrollIntoView.mockClear();

    scrollHeight = 24;
    await userEvent.type(input, '{backspace}');
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('숨긴 채 처음 그려지면(잰 높이 0) 높이를 0 으로 적지 않아, 보이게 되면 한 줄 칸이 보인다', () => {
    // jsdom 의 scrollHeight 0 = 숨긴 칸(display:none)에서 잰 값과 같다
    render(<TextArea aria-label="메모" value="" onChange={vi.fn()} />);

    const input = screen.getByRole('textbox', { name: '메모' });
    expect(input.style.height).toBe('');
    expect(input).toHaveAttribute('rows', '1');
  });

  it('아래 줄 오른쪽 버튼이 그대로 동작한다', async () => {
    const onSend = vi.fn();
    render(
      <TextArea
        aria-label="질문"
        send={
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
