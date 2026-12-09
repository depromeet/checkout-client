// 잡으려는 실패: 앞 메시지를 한 번 못 받으면 맨 위가 보이는 채로 실패와 재요청이 끝없이 이어지거나,
// 반대로 다시 올려도 영영 다시 받지 않아 실패 안내가 남는다. jsdom 에 관찰자가 없어 브라우저 경계(IntersectionObserver)만 흉내 낸다(C-35)
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChatMessageList } from '@/features/chat/components/ChatMessageList';

type ObserverCallback = (entries: Array<{ isIntersecting: boolean }>) => void;

let callbacks: ObserverCallback[] = [];

/** 가장 최근에 건 관찰자에게 맨 위가 보이는지 알린다 */
function topIs(visible: boolean) {
  const callback = callbacks.at(-1);
  if (callback === undefined) throw new Error('관찰자가 없다');
  act(() => callback([{ isIntersecting: visible }]));
}

beforeEach(() => {
  callbacks = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: ObserverCallback) {
        callbacks.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderList(older: { failed: boolean; onLoad: () => void }) {
  const props = {
    messages: [],
    showProcessingNotice: false,
    unsentQuestion: null,
    pastUnsentQuestions: [],
    onRetry: () => {},
    onResend: () => {},
    empty: null,
  };
  const view = render(
    <ChatMessageList
      {...props}
      older={{ hasMore: true, isFetching: false, ...older }}
    />,
  );
  const rerender = (failed: boolean) =>
    view.rerender(
      <ChatMessageList
        {...props}
        older={{ hasMore: true, isFetching: false, ...older, failed }}
      />,
    );
  return { rerender };
}

describe('앞 메시지 받기', () => {
  it('맨 위가 보이면 받는다', () => {
    const onLoad = vi.fn();
    renderList({ failed: false, onLoad });

    topIs(true);

    expect(onLoad).toHaveBeenCalledOnce();
  });

  it('실패한 뒤에는 맨 위가 보이는 채로 다시 받지 않고, 벗어났다 다시 닿으면 한 번 더 받는다', () => {
    const onLoad = vi.fn();
    const { rerender } = renderList({ failed: false, onLoad });
    rerender(true);

    topIs(true);
    expect(onLoad).not.toHaveBeenCalled();

    topIs(false);
    topIs(true);
    expect(onLoad).toHaveBeenCalledOnce();
  });
});
