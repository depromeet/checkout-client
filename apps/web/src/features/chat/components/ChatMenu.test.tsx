// 잡으려는 실패: 챗봇 ⋯ 메뉴를 연 채 휴대폰 뒤로 가기를 누르면 메뉴째 앞 화면으로 나가는 것,
// 메뉴 → [새 대화 시작하기] 확인 창에서 뒤로 가기 한 번에 창이 닫히지 않거나 새 대화를 시작해 버리는 것,
// 메뉴를 바깥 눌러 닫은 뒤 쌓은 칸이 남아 뒤로 가기를 한 번 더 눌러야 화면이 넘어가는 것
// 메뉴 · 확인 창의 그리기와 [새 대화 시작하기] 흐름은 `ChatScreen.test.tsx` 가 본다
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_COPY } from '@/features/chat/chat-copy';
import { ChatMenu } from '@/features/chat/components/ChatMenu';
import { dailyLimitSchema } from '@/lib/api/chat-message.schema';

const DAILY_LIMIT = dailyLimitSchema.parse({
  used: 3,
  limit: 20,
  resetAt: '2026-12-12T00:00:00Z',
});

const onStartNewChat = vi.fn();

function renderMenu() {
  return render(
    <ChatMenu
      dailyLimit={DAILY_LIMIT}
      canStartNewChat
      onStartNewChat={onStartNewChat}
    />,
  );
}

// jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다(공용 Dialog 테스트와 같음)
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
  // 앞 시험이 남긴 앞으로 가기 칸을 잘라, 지금 칸이 맨 끝이 되게 한다
  window.history.pushState(null, '', '/chat');
});

afterEach(() => {
  onStartNewChat.mockReset();
});

/** jsdom 의 history.back() 도 비동기다 — popstate 가 올 때까지 기다린다 */
async function goBack() {
  const popped = new Promise<void>((resolve) => {
    window.addEventListener('popstate', () => resolve(), { once: true });
  });
  window.history.back();
  await act(() => popped);
}

function isModalEntry() {
  const state: unknown = window.history.state;
  return typeof state === 'object' && state !== null && 'modalDialog' in state;
}

describe('ChatMenu — 뒤로 가기', () => {
  it('메뉴를 연 채 휴대폰 뒤로 가기를 누르면 메뉴만 닫히고 챗봇에 머문다', async () => {
    const user = userEvent.setup();
    const baseLength = window.history.length;
    renderMenu();

    await user.click(screen.getByRole('button', { name: CHAT_COPY.moreLabel }));
    expect(window.history.length).toBe(baseLength + 1);
    await goBack();

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/chat');
  });

  it('메뉴 → 확인 창은 칸을 넘겨받아, 뒤로 가기 한 번에 창만 닫히고 새 대화를 시작하지 않는다', async () => {
    const user = userEvent.setup();
    const baseLength = window.history.length;
    renderMenu();

    await user.click(screen.getByRole('button', { name: CHAT_COPY.moreLabel }));
    await user.click(
      screen.getByRole('menuitem', { name: CHAT_COPY.startNewChat }),
    );
    const dialog = screen.getByRole('dialog', {
      name: CHAT_COPY.newChatConfirmTitle,
    });
    expect(
      within(dialog).getByRole('button', { name: CHAT_COPY.startNewChat }),
    ).toBeInTheDocument();
    // 칸은 메뉴가 쌓은 하나 그대로다
    expect(window.history.length).toBe(baseLength + 1);
    await goBack();

    expect(
      screen.queryByRole('dialog', { name: CHAT_COPY.newChatConfirmTitle }),
    ).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/chat');
    expect(isModalEntry()).toBe(false);
    expect(onStartNewChat).not.toHaveBeenCalled();
  });

  it('메뉴 밖을 누르면 메뉴가 닫히고, 메뉴가 쌓은 기록 칸을 걷는다', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: CHAT_COPY.moreLabel }));
    fireEvent.pointerDown(document.body);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await vi.waitFor(() => expect(isModalEntry()).toBe(false));
  });
});
