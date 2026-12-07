// 잡으려는 실패: 버튼을 연타하면 같은 변경 요청(질문 · 다시 묻기 · 새 대화 · 원문 열기)이 서버로 두 번 간다 — 공백만 다른 질문도 같은 질문이다.
// 보낸 횟수는 네트워크 층에서만 보여서 fetch 를 흉내 낸다 — 응답은 실패(409)로만 끝내 서버 응답 모양을 지어내지 않는다.
import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useOpenOriginal,
  useRetryAnswer,
  useSendQuestion,
  useStartNewChat,
} from '@/features/chat/chat-queries';

const fetchMock = vi.fn<typeof fetch>();
let answerAll: () => void = () => {};

/** 응답을 붙잡아 두었다가 `answerAll()` 로 한꺼번에 실패시킨다 — 그 사이가 "진행 중" */
function holdResponses() {
  const waiting: Array<(response: Response) => void> = [];
  fetchMock.mockImplementation(
    () => new Promise((resolve) => waiting.push(resolve)),
  );
  answerAll = () => {
    for (const resolve of waiting.splice(0))
      resolve(new Response(null, { status: 409 }));
  };
}

function renderWithClient<T>(useHook: () => T) {
  const queryClient = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(useHook, { wrapper });
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  holdResponses();
});

afterEach(() => {
  answerAll();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

/** 훅마다 변수 타입이 달라, 표에서는 "같은 값을 두 번 넘기는지"만 보게 넓힌다 (메서드 모양이라 변수 타입을 따지지 않는다) */
interface MutationProbe {
  mutate(variables: unknown): void;
  isPending: boolean;
}

interface Case {
  name: string;
  useHook: () => MutationProbe;
  variables: unknown;
}

const cases: Case[] = [
  { name: '질문 보내기', useHook: useSendQuestion, variables: '안녕' },
  { name: '다시 묻기', useHook: useRetryAnswer, variables: 7 },
  {
    name: '새 대화 시작하기',
    useHook: useStartNewChat,
    variables: undefined,
  },
  { name: '원문 열기', useHook: useOpenOriginal, variables: 3 },
];

describe('채팅 변경 요청', () => {
  it.each(cases)(
    '$name — 진행 중에 같은 요청을 연타해도 한 번만 보내고, 끝난 뒤에는 다시 보낸다',
    async ({ useHook, variables }) => {
      const { result } = renderWithClient(useHook);
      const mutate = (value: unknown) => result.current.mutate(value);

      act(() => {
        mutate(variables);
        mutate(variables);
      });
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

      act(() => answerAll());
      await waitFor(() => expect(result.current.isPending).toBe(false));

      act(() => mutate(variables));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    },
  );

  it('질문 보내기 — 앞뒤 공백만 다른 질문은 같은 질문이라 한 번만 보낸다', async () => {
    const { result } = renderWithClient(() => useSendQuestion());

    act(() => {
      result.current.mutate('안녕');
      result.current.mutate('안녕 ');
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    act(() => answerAll());
    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('다시 묻기 — 다른 답변을 이어 누르면 각각 보낸다', async () => {
    const { result } = renderWithClient(() => useRetryAnswer());

    act(() => {
      result.current.mutate(7);
      result.current.mutate(8);
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});
