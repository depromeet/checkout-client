// 잡으려는 실패: 버튼을 연타하면 같은 변경 요청(질문 · 다시 묻기 · 새 대화 · 원문 열기)이 서버로 두 번 간다 — 공백만 다른 질문도 같은 질문이다.
// 보낸 횟수는 네트워크 층에서만 보여서 fetch 를 흉내 낸다 — 응답은 실패(409)로만 끝내 서버 응답 모양을 지어내지 않는다.
import type { ReactNode } from 'react';

import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_API } from '@/features/chat/chat-api';
import {
  chatQueries,
  QuestionNotSentError,
  useOpenOriginal,
  useRetryAnswer,
  useSendQuestion,
  useStartNewChat,
} from '@/features/chat/chat-queries';
import { flattenMessages } from '@/features/chat/utils';
import { setAccessToken } from '@/lib/api/access-token';
import { getCurrentChatSchema } from '@/lib/api/get-current-chat.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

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

function renderWithClient<T>(
  useHook: () => T,
  queryClient = new QueryClient(),
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(useHook, { wrapper });
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  // 로그인해 토큰이 있는 상태 — 토큰이 없으면 요청 전에 재발급부터 한다(client-auth.test.ts)
  setAccessToken('test-token');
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
  {
    name: '원문 열기',
    useHook: useOpenOriginal,
    variables: { savedItemId: 3, messageId: 7 },
  },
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

  it('원문 열기 — 같은 저장물이라도 다른 답변에서 열면 각각 보낸다', async () => {
    const { result } = renderWithClient(() => useOpenOriginal());

    act(() => {
      result.current.mutate({ savedItemId: 3, messageId: 7 });
      result.current.mutate({ savedItemId: 3, messageId: 8 });
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});

// 잡으려는 실패: 탭에 들어오며 시작한 대화 받기(staleTime 0)가 질문을 보낸 뒤에 도착해, 그 옛 응답이 방금 보낸 질문과
// 만드는 중인 답변을 지운다 — 그러면 기다리기도 멈춰 답변이 안 보인다. 진짜 서버로는 순서를 맞춰 만들 수 없어
// 위와 같이 fetch 만 흉내 내고(C-35) 쿼리 훅 · 캐시는 진짜를 쓴다. 응답은 서버 봉투에 담아 진짜 응답 스키마를 거친다
function buildMessage(overrides: Record<string, unknown>) {
  return {
    id: 1,
    role: 'USER',
    status: 'DONE',
    content: '회의록 템플릿',
    failCode: null,
    retryable: false,
    createdAt: '2026-12-12T03:00:00Z',
    references: [],
    ...overrides,
  };
}

const dailyLimit = { used: 5, limit: 30, resetAt: '2026-12-12T15:00:00Z' };

// 질문을 보내기 전의 대화 — 탭에 들어오며 받기 시작한 응답도 이 모양이다
const before = {
  chatId: 7,
  hasSavedItems: true,
  hasProcessingItems: false,
  dailyLimit,
  messages: [],
  hasMore: false,
};

const sent = {
  chatId: 7,
  question: buildMessage({ id: 1 }),
  answer: buildMessage({
    id: 2,
    role: 'ASSISTANT',
    status: 'GENERATING',
    content: '',
  }),
  dailyLimit: { ...dailyLimit, used: 6 },
  hasProcessingItems: false,
};

function respond(data: unknown, status = 200) {
  return new Response(JSON.stringify({ data }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('질문 보내기 (C-2)', () => {
  it('진행 중인 대화 받기가 보낸 뒤에 도착해도 보낸 질문과 만드는 중인 답변이 남는다', async () => {
    const queryClient = makeQueryClient();
    const { queryKey } = chatQueries.current();
    queryClient.setQueryData(queryKey, {
      pages: [getCurrentChatSchema.parse(before)],
      pageParams: [null],
    });
    // 탭에 들어오며 시작한 받기 — 질문을 보낸 뒤에야 옛 응답으로 끝난다
    let finishStaleFetch: () => void = () => {};
    fetchMock.mockImplementation((input, init) => {
      const { pathname } = new URL(String(input));
      if (
        pathname.endsWith(CHAT_API.messages) &&
        init !== undefined &&
        init.method === 'POST'
      )
        return Promise.resolve(respond(sent, 201));
      return new Promise((resolve) => {
        finishStaleFetch = () => resolve(respond(before));
      });
    });
    // 팩토리 옵션(조회 함수 · staleTime 0)으로 시작해야 실제로 받는다 — setQueryData 로 만든 쿼리에는 조회 함수가 없다
    void queryClient.prefetchInfiniteQuery(chatQueries.current());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());

    const { result } = renderWithClient(() => useSendQuestion(), queryClient);
    act(() => result.current.mutate('회의록 템플릿'));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    await act(async () => finishStaleFetch());

    const data = queryClient.getQueryData(queryKey);
    expect(data).toBeDefined();
    expect(
      flattenMessages(data === undefined ? [] : data.pages).map(
        (message) => message.id,
      ),
    ).toEqual([1, 2]);
  });

  // 잡으려는 실패: 오프라인에서 보낸 질문이 저장 여부를 확인하려고 대화 받기(C-1)를 기다리다 멈춰, 질문이 사라진 채 입력창만 꺼진다(#298)
  it('오프라인에서 보내면 대화를 다시 받지 않고 보내지 못한 질문으로 끝난다', async () => {
    const queryClient = makeQueryClient();
    queryClient.setQueryData(chatQueries.current().queryKey, {
      pages: [getCurrentChatSchema.parse(before)],
      pageParams: [null],
    });
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    onlineManager.setOnline(false);

    try {
      const { result } = renderWithClient(() => useSendQuestion(), queryClient);
      act(() => result.current.mutate('회의록 템플릿'));
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toBeInstanceOf(QuestionNotSentError);
      expect(fetchMock).toHaveBeenCalledOnce();
    } finally {
      onlineManager.setOnline(true);
    }
  });
});
