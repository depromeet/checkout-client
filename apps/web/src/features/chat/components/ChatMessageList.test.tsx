// 잡으려는 실패: 앞 메시지를 한 번 못 받으면 맨 위가 보이는 채로 실패와 재요청이 끝없이 이어지거나,
// 반대로 다시 올려도 영영 다시 받지 않아 실패 안내가 남는다. 다른 기기에서 새 대화를 시작해 대화가 비었는데
// 붙을 메시지가 사라진 지난 보내지 못한 질문 때문에 첫 진입 안내 대신 빈 화면이 된다. 위로 올려 읽는데 새 답변이 없다고 ↓ 버튼이 안 뜬다.
// ↓ 버튼이 맨 아래로 뚝 끊기듯 옮기거나, 동작 줄이기인데도 부드럽게 움직인다. 목록이 먼저 줄고 키보드 열림 표시가 늦게 붙으면 최신 답변이 가려진다.
// 이전 대화를 읽다 키보드를 열면 입력창 바로 위에 보이던 내용이 키보드 뒤로 사라지거나, 내렸을 때 읽던 자리로 돌아오지 않는다 · 돌린 직후 브라우저가 스스로 옛 자리로 옮긴다 · 맨 아래에서 키보드를 연 직후 붙은 새 답변을 따라간 스크롤을 되돌린다(#285).
// 이미지 상세나 다른 탭에 갔다 돌아오면 보던 답변 대신 맨 위가 보인다(#480).
// jsdom 에 없는 IntersectionObserver · ResizeObserver 는 브라우저 경계에서 흉내 낸다(C-35).
import { Activity } from 'react';

import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_COPY } from '@/features/chat/chat-copy';
import { ChatMessageList } from '@/features/chat/components/ChatMessageList';
import { messageSchema } from '@/lib/api/chat-message.schema';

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
  document.documentElement.removeAttribute('data-keyboard-open');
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
    emptyHasIllustration: false,
    footer: null,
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

describe('빈 대화', () => {
  it('지난 보내지 못한 질문이 붙을 메시지가 없으면 첫 진입 안내를 보인다', () => {
    render(
      <ChatMessageList
        messages={[]}
        showProcessingNotice={false}
        unsentQuestion={null}
        pastUnsentQuestions={[{ content: '견적서 양식', afterId: 5 }]}
        older={{
          hasMore: false,
          isFetching: false,
          failed: false,
          onLoad: () => {},
        }}
        onRetry={() => {}}
        onResend={() => {}}
        empty={<p>첫 진입 안내</p>}
        emptyHasIllustration={false}
        footer={null}
      />,
    );

    expect(screen.getByText('첫 진입 안내')).toBeInTheDocument();
  });
});

describe('대화 스크롤', () => {
  const answer = messageSchema.parse({
    id: 2,
    role: 'ASSISTANT',
    status: 'DONE',
    content: '찾았어요.',
    failCode: null,
    retryable: false,
    createdAt: '2026-12-12T03:00:10Z',
    references: [],
  });

  let resizeCallbacks: Array<() => void>;

  beforeEach(() => {
    resizeCallbacks = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resizeCallbacks.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
  });

  // jsdom 은 배치를 계산하지 않는다 — 스크롤 칸의 높이 · 위치만 흉내 내고 스크롤 이벤트를 보낸다
  function scrollTo(scroll: HTMLElement, scrollTop: number) {
    Object.defineProperty(scroll, 'scrollHeight', {
      value: 2000,
      configurable: true,
    });
    Object.defineProperty(scroll, 'clientHeight', {
      value: 600,
      configurable: true,
    });
    scroll.scrollTop = scrollTop;
    fireEvent.scroll(scroll);
  }

  function renderScroll({
    emptyHasIllustration = false,
    messages = [answer],
  } = {}) {
    const { container } = render(
      <ChatMessageList
        messages={messages}
        showProcessingNotice={false}
        unsentQuestion={null}
        pastUnsentQuestions={[]}
        onRetry={() => {}}
        onResend={() => {}}
        empty={null}
        emptyHasIllustration={emptyHasIllustration}
        footer={null}
        older={{
          hasMore: false,
          isFetching: false,
          failed: false,
          onLoad: () => {},
        }}
      />,
    );
    const scroll = container.querySelector('[class*="overflow-y"]');
    if (!(scroll instanceof HTMLElement)) throw new Error('스크롤 칸이 없다');
    return scroll;
  }

  function shrinkScroll(scroll: HTMLElement) {
    Object.defineProperty(scroll, 'clientHeight', { value: 320 });
    act(() => resizeCallbacks.forEach((resize) => resize()));
  }

  it('위로 올려 읽으면 새 답변이 없어도 ↓ 버튼이 보이고, 맨 아래에 닿으면 사라진다(시안 3275:125395)', () => {
    const scroll = renderScroll();
    scrollTo(scroll, 400);
    expect(
      screen.getByRole('button', { name: CHAT_COPY.scrollToLatest }),
    ).toBeInTheDocument();

    scrollTo(scroll, 1400);
    expect(
      screen.queryByRole('button', { name: CHAT_COPY.scrollToLatest }),
    ).not.toBeInTheDocument();
  });

  it.each([
    {
      state: '최신 대화',
      initialScrollTop: 1400,
      messages: [answer],
      emptyHasIllustration: false,
      expected: 2000,
    },
    {
      // 바닥 끝선을 지킨다(#285) — 칸이 600 → 320 으로 준 만큼 내려 입력창 바로 위 내용이 그대로 보인다
      state: '이전 대화',
      initialScrollTop: 400,
      messages: [answer],
      emptyHasIllustration: false,
      expected: 680,
    },
    {
      state: '저장물 0개 안내',
      initialScrollTop: 0,
      messages: [],
      emptyHasIllustration: true,
      expected: 2000,
    },
  ])(
    '키보드를 열어 목록 높이가 줄 때 $state의 스크롤을 맞춘다',
    ({ initialScrollTop, messages, emptyHasIllustration, expected }) => {
      const scroll = renderScroll({ messages, emptyHasIllustration });
      scrollTo(scroll, initialScrollTop);

      document.documentElement.setAttribute('data-keyboard-open', '');
      shrinkScroll(scroll);

      expect(scroll.scrollTop).toBe(expected);
    },
  );

  it('다른 화면에 갔다 돌아오면 브라우저가 스크롤을 잃었어도 보던 자리로 돌아온다', () => {
    const renderIn = (mode: 'visible' | 'hidden') => (
      <Activity mode={mode}>
        <ChatMessageList
          messages={[answer]}
          showProcessingNotice={false}
          unsentQuestion={null}
          pastUnsentQuestions={[]}
          onRetry={() => {}}
          onResend={() => {}}
          empty={null}
          emptyHasIllustration={false}
          footer={null}
          older={{
            hasMore: false,
            isFetching: false,
            failed: false,
            onLoad: () => {},
          }}
        />
      </Activity>
    );
    const { container, rerender } = render(renderIn('visible'));
    const scroll = container.querySelector('[class*="overflow-y"]');
    if (!(scroll instanceof HTMLElement)) throw new Error('스크롤 칸이 없다');
    scrollTo(scroll, 400);

    rerender(renderIn('hidden'));
    scroll.scrollTop = 0;
    rerender(renderIn('visible'));

    expect(scroll.scrollTop).toBe(400);
  });

  it('이전 대화를 읽다 키보드를 열었다 내리면 읽던 자리로 돌아온다', () => {
    const scroll = renderScroll();
    scrollTo(scroll, 400);
    document.documentElement.setAttribute('data-keyboard-open', '');
    shrinkScroll(scroll);

    document.documentElement.removeAttribute('data-keyboard-open');
    Object.defineProperty(scroll, 'clientHeight', { value: 600 });
    act(() => resizeCallbacks.forEach((resize) => resize()));

    expect(scroll.scrollTop).toBe(400);
  });

  it('맨 아래에서 키보드를 내리면 브라우저가 스크롤을 빼도 다시 맨 아래에 붙인다', () => {
    const scroll = renderScroll();
    scrollTo(scroll, 1400);
    document.documentElement.setAttribute('data-keyboard-open', '');
    shrinkScroll(scroll);

    // iOS · WebKit: 내리면 칸이 늘었다가 하단 탭이 돌아와 다시 줄고, 스크롤은 그대로 남았다
    document.documentElement.removeAttribute('data-keyboard-open');
    Object.defineProperty(scroll, 'clientHeight', { value: 600 });
    act(() => resizeCallbacks.forEach((resize) => resize()));
    Object.defineProperty(scroll, 'clientHeight', { value: 546 });
    scroll.scrollTop = 1400;
    fireEvent.scroll(scroll);
    act(() => resizeCallbacks.forEach((resize) => resize()));

    expect(scroll.scrollTop).toBe(2000);

    // WebKit: 붙인 직후 스스로 하단 탭 높이만큼 올렸다
    scroll.scrollTop = 1946;
    fireEvent.scroll(scroll);
    expect(scroll.scrollTop).toBe(2000);
  });

  it('키보드를 내려 읽던 자리로 돌린 직후 브라우저가 스스로 옮기면 되돌리고, 손가락으로 스크롤하면 막지 않는다', () => {
    const scroll = renderScroll();
    scrollTo(scroll, 400);
    document.documentElement.setAttribute('data-keyboard-open', '');
    shrinkScroll(scroll);
    document.documentElement.removeAttribute('data-keyboard-open');
    Object.defineProperty(scroll, 'clientHeight', { value: 600 });
    act(() => resizeCallbacks.forEach((resize) => resize()));

    // iOS 실기기: 맞춘 직후 스스로 옛 자리로 옮겼다
    scroll.scrollTop = 605;
    fireEvent.scroll(scroll);
    expect(scroll.scrollTop).toBe(400);

    fireEvent.touchStart(scroll);
    scroll.scrollTop = 300;
    fireEvent.scroll(scroll);
    expect(scroll.scrollTop).toBe(300);
  });

  it('맨 아래에서 키보드를 연 직후 새 답변이 붙으면 따라 내려간 자리를 되돌리지 않는다', () => {
    const list = (messages: (typeof answer)[]) => (
      <ChatMessageList
        messages={messages}
        showProcessingNotice={false}
        unsentQuestion={null}
        pastUnsentQuestions={[]}
        onRetry={() => {}}
        onResend={() => {}}
        empty={null}
        emptyHasIllustration={false}
        footer={null}
        older={{
          hasMore: false,
          isFetching: false,
          failed: false,
          onLoad: () => {},
        }}
      />
    );
    const { container, rerender } = render(list([answer]));
    const scroll = container.querySelector('[class*="overflow-y"]');
    if (!(scroll instanceof HTMLElement)) throw new Error('스크롤 칸이 없다');
    scrollTo(scroll, 1400);
    document.documentElement.setAttribute('data-keyboard-open', '');
    shrinkScroll(scroll);

    // 새 답변이 붙어 전체가 늘고 앱이 맨 아래로 따라간다
    Object.defineProperty(scroll, 'scrollHeight', {
      value: 2400,
      configurable: true,
    });
    rerender(list([answer, { ...answer, id: answer.id + 1 }]));
    fireEvent.scroll(scroll);

    expect(scroll.scrollTop).toBe(2400);
  });

  it('목록이 먼저 줄어도 키보드 열림 표시가 붙으면 빈 화면 안내를 입력창 위로 올린다', async () => {
    const scroll = renderScroll({ messages: [], emptyHasIllustration: true });
    scrollTo(scroll, 0);
    shrinkScroll(scroll);
    expect(scroll.scrollTop).toBe(0);

    await act(async () => {
      document.documentElement.setAttribute('data-keyboard-open', '');
    });

    expect(scroll.scrollTop).toBe(2000);
  });

  it.each([
    { reduced: false, behavior: 'smooth' },
    { reduced: true, behavior: 'auto' },
  ])(
    '↓ 버튼을 누르면 맨 아래로 옮긴다 — 동작 줄이기 $reduced 면 $behavior',
    async ({ reduced, behavior }) => {
      // jsdom 에는 matchMedia · scrollTo 가 없다 — 동작 줄이기 설정과 스크롤 호출만 흉내 낸다
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: reduced && query === '(prefers-reduced-motion: reduce)',
      }));
      const scroll = renderScroll();
      const scrollToSpy = vi.fn();
      scroll.scrollTo = scrollToSpy;

      scrollTo(scroll, 400);
      fireEvent.click(
        screen.getByRole('button', { name: CHAT_COPY.scrollToLatest }),
      );

      expect(scrollToSpy).toHaveBeenCalledWith({ top: 2000, behavior });
    },
  );
});
