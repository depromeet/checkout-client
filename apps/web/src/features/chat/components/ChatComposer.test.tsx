// 잡으려는 실패: Enter 가 줄바꿈과 보내기를 거꾸로 한다 · 한글 조합 중 Enter 로 반쯤 쓴 글이 나간다 ·
// 공백뿐인 글이나 꺼진 동안 · 보내기만 막힌 동안(답변 대기 · 저장물 0개) 보내진다 · 보낸 뒤 글이 남는다 · 되돌릴 때 그사이 새로 쓴 글을 덮는다 · 보내기 버튼을 누르면 휴대폰 키보드가 닫힌다 · 휴대폰 키보드의 엔터 키가 줄바꿈 모양이라 보내기인 줄 모른다. 모양 · 여러 줄 · 500자 안내는 공용 ChatInput 시험이 본다
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CHAT_COPY } from '@/features/chat/chat-copy';
import { ChatComposer } from '@/features/chat/components/ChatComposer';

const [PLACEHOLDER] = CHAT_COPY.placeholders;
const field = () => screen.getByRole('textbox', { name: PLACEHOLDER });

function renderComposer({ disabled = false, sendDisabled = false } = {}) {
  const onSend =
    vi.fn<(question: string, restoreQuestion: () => boolean) => void>();
  const user = userEvent.setup();
  render(
    <ChatComposer
      disabled={disabled}
      sendDisabled={sendDisabled}
      placeholder={PLACEHOLDER}
      onSend={onSend}
    />,
  );
  return { user, onSend };
}

describe('보내기', () => {
  it('Enter 는 보내고 입력창을 비운다 · Shift+Enter 는 줄을 바꾼다', async () => {
    const { user, onSend } = renderComposer();
    await user.type(field(), '회의록');
    await user.keyboard('{Shift>}{Enter}{/Shift}템플릿');
    expect(onSend).not.toHaveBeenCalled();

    await user.keyboard('{Enter}');
    expect(onSend).toHaveBeenCalledWith('회의록\n템플릿', expect.any(Function));
    expect(field()).toHaveValue('');
  });

  it('보내기 버튼으로도 보낸다', async () => {
    const { user, onSend } = renderComposer();
    await user.type(field(), '회의록');
    await user.click(screen.getByRole('button', { name: CHAT_COPY.sendLabel }));

    expect(onSend).toHaveBeenCalledWith('회의록', expect.any(Function));
  });

  it('보내기 버튼을 눌러도 입력창에 포커스가 남아 이어서 쓸 수 있다', async () => {
    const { user } = renderComposer();
    await user.type(field(), '회의록');
    await user.click(screen.getByRole('button', { name: CHAT_COPY.sendLabel }));

    expect(field()).toHaveFocus();
  });

  it('한글 조합 중의 Enter 는 보내지 않는다', async () => {
    const { user, onSend } = renderComposer();
    await user.type(field(), '회의');
    fireEvent.keyDown(field(), { key: 'Enter', isComposing: true });

    expect(onSend).not.toHaveBeenCalled();
  });

  it('공백뿐인 글은 보내지 않는다', async () => {
    const { user, onSend } = renderComposer();
    await user.type(field(), '   ');
    await user.keyboard('{Enter}');

    expect(onSend).not.toHaveBeenCalled();
  });

  it('보내기가 막혀 부르는 쪽이 되돌리면 쓴 글이 입력창에 돌아온다', async () => {
    const { user, onSend } = renderComposer();
    // 실패는 요청이 끝난 뒤에 온다
    onSend.mockImplementation((_, restoreQuestion) =>
      queueMicrotask(restoreQuestion),
    );
    await user.type(field(), '회의록');
    await user.keyboard('{Enter}');

    await waitFor(() => expect(field()).toHaveValue('회의록'));
  });

  it('보내기가 막히기 전에 다음 글을 썼으면 되돌리지 않고, 되돌리지 못했다고 알린다', async () => {
    const { user, onSend } = renderComposer();
    let restoreQuestion = () => true;
    onSend.mockImplementation((_, restore) => {
      restoreQuestion = restore;
    });
    await user.type(field(), '회의록{Enter}');
    await user.type(field(), '견적서');

    expect(restoreQuestion()).toBe(false);
    expect(field()).toHaveValue('견적서');
  });

  it('꺼진 동안은 입력과 보내기를 모두 막는다', () => {
    renderComposer({ disabled: true });

    expect(field()).toBeDisabled();
    expect(
      screen.getByRole('button', { name: CHAT_COPY.sendLabel }),
    ).toBeDisabled();
  });

  it('보내기만 막힌 동안(답변 대기 · 저장물 0개)은 글을 쓸 수 있지만 Enter 로도 보내지 않는다', async () => {
    const { user, onSend } = renderComposer({ sendDisabled: true });
    await user.type(field(), '회의록');
    await user.keyboard('{Enter}');

    expect(onSend).not.toHaveBeenCalled();
    expect(field()).toHaveValue('회의록');
    expect(
      screen.getByRole('button', { name: CHAT_COPY.sendLabel }),
    ).toBeDisabled();
  });

  it('휴대폰 키보드의 엔터 키를 "보내기"로 띄운다', () => {
    renderComposer();
    expect(field()).toHaveAttribute('enterkeyhint', 'send');
  });
});
