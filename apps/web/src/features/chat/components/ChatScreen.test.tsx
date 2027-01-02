// 잡으려는 실패: 채팅 화면이 상태(첫 진입 · 0개 · 만드는 중 · 답변 · 실패 두 가지 · 보내지 못한 질문 · 정리 중)마다
// 시안과 다른 것을 그리거나, 버튼(보내기 · 다시 시도하기 · ⋯ 메뉴 · 새 대화)이 막혀야 할 때 열리고 열려야 할 때 막히는 것.
// 보내지 못한 질문의 실패 안내가 다음 질문을 보내면 사라지거나, 그 뒤 질문보다 아래로 가는 것,
// 다음 질문이 서버에 막혀 앞 질문이 다시 마지막인데 [다시 시도하기]가 없거나, 막힌 다음 질문의 실패 토스트가 가려지는 것(CHAT-06).
// 다른 탭에 갔다(화면이 <Activity> 로 숨겨짐) 돌아오면 이미 알린 실패 토스트가 다시 뜨거나, 숨겨진 동안 막힌 질문이 입력창에 돌아오지 않는 것(#170),
// 돌아와도 입력칸 문구가 그대로인 것(#332),
// 답변을 만드는 동안 입력까지 막히거나 보내지는 것, 그때 쓴 글이 답변이 끝나며 사라지는 것, 막힌 질문이 그사이 쓴 글 때문에 사라지는 것(#457),
// 제목 없이 온 관련 저장물 하나 때문에 대화 응답 전체를 받지 못하는 것(#181),
// 관련 저장물을 휠 클릭으로 열면 원문 열기가 기록되지 않는 것(#543).
// 대화는 캐시에 심고 뮤테이션 훅만 흉내 낸다 (C-44). 진짜 서버로 못 만드는 상태(실패 · 0개 등)를 여기서 본다
import { Activity } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_COPY } from '@/features/chat/chat-copy';
import {
  chatQueries,
  QuestionNotSentError,
} from '@/features/chat/chat-queries';
import { ChatScreen } from '@/features/chat/components/ChatScreen';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import {
  AI_REAGREE_COPY,
  CONSENT_REQUIRED_TITLE,
  REAGREE_LABEL,
} from '@/features/consent/consent-copy';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import {
  type ChatMessage,
  messageSchema,
  type Reference,
} from '@/lib/api/chat-message.schema';
import {
  type CurrentChatPage,
  getCurrentChatSchema,
} from '@/lib/api/get-current-chat.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { chatItemRoute, ROUTES } from '@/lib/routes';

// 저장물 0개의 [정보 담기]가 탭 이동 훅을 쓴다 — 옮긴 뒤는 ChatAddItemLink.test 가 본다
vi.mock('next/navigation', () => ({
  usePathname: () => '/chat',
  useRouter: () => ({}),
}));

// 뮤테이션은 "불렀나"와 상태에 따른 그리기만 본다 — 훅마다 이 테스트가 정한 상태를 돌려준다
const { mutations, mutationDouble } = vi.hoisted(() => {
  const noError: Error | null = null;
  const double = (
    overrides: Partial<{ isError: boolean; error: Error | null }> = {},
  ) => ({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isError: false,
    error: noError,
    ...overrides,
  });
  return {
    mutationDouble: double,
    mutations: {
      send: double(),
      retry: double(),
      newChat: double(),
      openOriginal: double(),
      agree: double(),
    },
  };
});

vi.mock('@/features/chat/chat-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  // 화면은 보내기를 mutateAsyncOnce 로 부른다 — 흉내는 mutate 콜백으로 이어, "불렀나"와 끝나는 때를 mutate 한 곳에서 정한다
  useSendQuestion: () => ({
    ...mutations.send,
    mutateAsyncOnce: (content: string) =>
      new Promise((resolve, reject) =>
        mutations.send.mutate(content, { onSuccess: resolve, onError: reject }),
      ),
  }),
  useRetryAnswer: () => mutations.retry,
  useStartNewChat: () => mutations.newChat,
  useOpenOriginal: () => mutations.openOriginal,
}));

vi.mock('@/features/member/member-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useAgreeTerms: () => mutations.agree,
}));

// 만드는 중 답변은 떠 있는 동안 다시 부른다(C-3) — 다시 부르기 흐름은 진짜 서버로 보고, 여기서는 응답 없이 멈춰 둔다.
// 대화는 들어올 때마다 다시 받는다(staleTime 0) — 심어 둔 대화를 그대로 보도록 응답 없이 멈춰 둔다
vi.mock('@/features/chat/chat-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMessage: () => new Promise(() => {}),
  getCurrentChat: () => new Promise(() => {}),
}));

type SavedReference = Extract<Reference, { deleted: false }>;

function buildMessage(overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: 2,
    role: 'ASSISTANT',
    status: 'DONE',
    content: '**찾았어요.**',
    failCode: null,
    retryable: false,
    createdAt: '2026-12-12T03:00:10Z',
    references: [],
    ...overrides,
  };
}

function buildReference(
  overrides: Partial<SavedReference> = {},
): SavedReference {
  return {
    savedItemId: 55,
    itemType: 'LINK',
    deleted: false,
    title: '노션 회의록 템플릿',
    savedAt: '2026-11-20T01:00:00Z',
    originalUrl: 'https://example.com/notion',
    cited: true,
    memoOnly: false,
    ...overrides,
  };
}

const question = buildMessage({
  id: 1,
  role: 'USER',
  content: '회의록 템플릿',
});

const LATEST: CurrentChatPage = {
  chatId: 7,
  hasSavedItems: true,
  hasProcessingItems: false,
  dailyLimit: { used: 5, limit: 30, resetAt: '2026-12-12T15:00:00Z' },
  messages: [],
  hasMore: false,
};

const ME = myInfoSchema.parse({
  memberId: 1,
  nickname: '현영',
  loginProvider: 'KAKAO',
  email: null,
  joinedAt: '2026-11-20T01:00:00Z',
  termsAgreementRequired: false,
  aiTransferAgreed: true,
});

function renderScreen({
  messages = [],
  latest = {},
  me = {},
}: {
  messages?: ChatMessage[];
  latest?: Partial<CurrentChatPage>;
  me?: Partial<typeof ME>;
} = {}) {
  const queryClient = makeQueryClient();
  // 서버 응답과 같은 모양인지 스키마로 확인하고 심는다 (C-45)
  queryClient.setQueryData(chatQueries.current().queryKey, {
    pages: [getCurrentChatSchema.parse({ ...LATEST, ...latest, messages })],
    pageParams: [null],
  });
  queryClient.setQueryData(memberQueries.me().queryKey, { ...ME, ...me });
  // 다른 탭에 가면 Next 가 화면을 <Activity> 로 숨긴다(cacheComponents) — 같은 방식으로 숨겼다 보여 준다
  const screenIn = (mode: 'visible' | 'hidden') => (
    <QueryClientProvider client={queryClient}>
      <Activity mode={mode}>
        <CollectionAddMenuRequest>
          <ChatScreen />
        </CollectionAddMenuRequest>
      </Activity>
    </QueryClientProvider>
  );
  const view = render(screenIn('visible'));
  const show = (mode: 'visible' | 'hidden') => view.rerender(screenIn(mode));
  return { user: userEvent.setup(), queryClient, show };
}

// 입력칸 문구는 들어올 때마다 다섯 중 하나다
const input = () =>
  screen.getByRole('textbox', {
    name: (name) => CHAT_COPY.placeholders.some((option) => option === name),
  });
const addItemLink = () => screen.getByRole('link', { name: CHAT_COPY.addItem });
const sendButton = () =>
  screen.getByRole('button', { name: CHAT_COPY.sendLabel });

beforeEach(() => {
  mutations.send = mutationDouble();
  mutations.retry = mutationDouble();
  mutations.newChat = mutationDouble();
  mutations.agree = mutationDouble();
  mutations.openOriginal = mutationDouble();
  // jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
});

describe('첫 진입 (CHAT-05)', () => {
  it('대화가 비었고 저장물이 있으면 인사하고, 보내면 쓴 질문을 넘긴다(앞뒤 공백은 보내기 훅이 뺀다)', async () => {
    const { user } = renderScreen();
    expect(
      screen.getByText(`현영님 ${CHAT_COPY.greetingWelcome}`),
    ).toBeInTheDocument();
    expect(screen.getByText(CHAT_COPY.greetingAsk)).toBeInTheDocument();

    await user.type(input(), '  회의록 템플릿  ');
    await user.click(sendButton());
    expect(mutations.send.mutate).toHaveBeenCalledWith(
      '  회의록 템플릿  ',
      expect.anything(),
    );
  });

  it('서버가 막아 보내지 못하면 쓴 글을 입력창에 되돌린다', async () => {
    mutations.send.mutate.mockImplementation(
      // 실패는 요청이 끝난 뒤에 온다
      (_: string, options: { onError: (error: unknown) => void }) =>
        queueMicrotask(() =>
          options.onError(
            new ApiError({
              kind: 'http',
              message: '지금은 보낼 수 없어요.',
              url: '/chats/current/messages',
              status: 409,
              code: 'ANSWER_GENERATING',
            }),
          ),
        ),
    );
    const { user } = renderScreen();
    await user.type(input(), '회의록 템플릿');
    await user.click(sendButton());

    await waitFor(() => expect(input()).toHaveValue('회의록 템플릿'));
  });

  it('보내는 동안 다른 탭에 갔다가 서버가 막아도, 돌아오면 쓴 글이 입력창에 있다', async () => {
    let block: (error: unknown) => void = () => {};
    mutations.send.mutate.mockImplementation(
      (_: string, options: { onError: (error: unknown) => void }) => {
        block = options.onError;
      },
    );
    const { user, show } = renderScreen();
    await user.type(input(), '회의록 템플릿');
    await user.click(sendButton());

    show('hidden');
    block(
      new ApiError({
        kind: 'http',
        message: '지금은 보낼 수 없어요.',
        url: '/chats/current/messages',
        status: 409,
        code: 'ANSWER_GENERATING',
      }),
    );
    show('visible');

    await waitFor(() => expect(input()).toHaveValue('회의록 템플릿'));
  });

  it('다른 탭에 갔다 돌아오면 입력칸 문구가 바뀐다', () => {
    const { show } = renderScreen();
    const before = input().getAttribute('placeholder');

    show('hidden');
    show('visible');

    expect(input().getAttribute('placeholder')).not.toBe(before);
  });

  it('저장물이 0개면 담기 안내와 컬렉션으로 가는 [정보 담기]를 보이고, 입력창은 두고 보내기만 막는다', async () => {
    const { user } = renderScreen({ latest: { hasSavedItems: false } });
    expect(
      screen.getByText(CHAT_COPY.noSavedItemsTitle[0]),
    ).toBeInTheDocument();
    expect(addItemLink()).toHaveAttribute('href', ROUTES.collection);

    await user.type(input(), '회의록 템플릿');
    expect(input()).toHaveValue('회의록 템플릿');
    expect(sendButton()).toBeDisabled();
    await user.keyboard('{Enter}');
    expect(mutations.send.mutate).not.toHaveBeenCalled();
  });

  it('대화가 비었으면 입력창 위 저장물 0개 안내는 없다 — 첫 진입 화면이 알린다', () => {
    renderScreen({ latest: { hasSavedItems: false } });
    expect(
      screen.queryByText(CHAT_COPY.noSavedItemsNotice),
    ).not.toBeInTheDocument();
  });
});

describe('대화가 있는데 저장물이 0개 (디자인 답변 12/10)', () => {
  const conversation = [question, buildMessage()];

  it('이전 대화는 보이고, 입력창 위에 질문할 수 없는 이유와 컬렉션으로 가는 [정보 담기]가 있으며 보내기만 막는다', async () => {
    const { user } = renderScreen({
      messages: conversation,
      latest: { hasSavedItems: false },
    });
    expect(screen.getByText('찾았어요.')).toBeInTheDocument();
    expect(screen.getByText(CHAT_COPY.noSavedItemsNotice)).toBeInTheDocument();
    expect(addItemLink()).toHaveAttribute('href', ROUTES.collection);

    await user.type(input(), '회의록 템플릿');
    expect(sendButton()).toBeDisabled();
  });

  it('동의를 철회했으면 철회 안내만 보인다', () => {
    renderScreen({
      messages: conversation,
      latest: { hasSavedItems: false },
      me: { aiTransferAgreed: false },
    });
    expect(
      screen.getByText(CHAT_COPY.consentWithdrawnNotice),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(CHAT_COPY.noSavedItemsNotice),
    ).not.toBeInTheDocument();
  });

  it('저장물이 있으면 안내가 없다', () => {
    renderScreen({ messages: conversation });
    expect(
      screen.queryByText(CHAT_COPY.noSavedItemsNotice),
    ).not.toBeInTheDocument();
  });
});

describe('답변 (CHAT-02 · CHAT-06)', () => {
  it('만드는 중이면 로딩 안내를 보이고, 글은 쓸 수 있지만 보내지 못한다. 답변이 끝나면 쓴 글은 남고 보낼 수 있다', async () => {
    const { user, queryClient } = renderScreen({
      messages: [question, buildMessage({ status: 'GENERATING', content: '' })],
    });
    expect(screen.getByText(CHAT_COPY.answerLoading)).toBeInTheDocument();

    await user.type(input(), '다음 질문{Enter}');
    expect(mutations.send.mutate).not.toHaveBeenCalled();
    expect(input()).toHaveValue('다음 질문');
    expect(sendButton()).toBeDisabled();

    act(() => {
      queryClient.setQueryData(chatQueries.current().queryKey, {
        pages: [
          getCurrentChatSchema.parse({
            ...LATEST,
            messages: [question, buildMessage()],
          }),
        ],
        pageParams: [null],
      });
    });
    await waitFor(() => expect(sendButton()).toBeEnabled());
    expect(input()).toHaveValue('다음 질문');
  });

  it.each(['send', 'retry', 'newChat'] as const)(
    '요청(%s)이 끝나기 전에도 글은 쓸 수 있지만 보내지 못한다',
    async (name) => {
      mutations[name].isPending = true;
      const { user } = renderScreen({ messages: [question, buildMessage()] });

      await user.type(input(), '다음 질문{Enter}');
      expect(mutations.send.mutate).not.toHaveBeenCalled();
      expect(input()).toHaveValue('다음 질문');
      expect(sendButton()).toBeDisabled();
    },
  );

  it('답변에 쓴 것만 받은 순서대로 보인다 · 메모 뱃지 · 삭제 · 열 수 없는 주소는 링크가 아니다', () => {
    renderScreen({
      messages: [
        question,
        buildMessage({
          references: [
            buildReference({ savedItemId: 1, title: '쓴 것' }),
            buildReference({ savedItemId: 2, title: '메모만', memoOnly: true }),
            {
              savedItemId: 3,
              itemType: 'IMAGE',
              deleted: true,
              title: null,
              savedAt: '2026-11-20T01:00:00Z',
              originalUrl: null,
              cited: true,
              memoOnly: false,
            },
            buildReference({
              savedItemId: 4,
              title: '위험한 주소',
              originalUrl: 'javascript:alert(1)',
            }),
            buildReference({
              savedItemId: 5,
              title: '쓰지 않은 것',
              cited: false,
            }),
          ],
        }),
      ],
    });

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringContaining('쓴 것'),
      expect.stringContaining('메모만'),
    ]);
    expect(screen.queryByText('쓰지 않은 것')).not.toBeInTheDocument();
    const [, memoLink] = links;
    expect(memoLink).toHaveTextContent(CHAT_COPY.memoBadge);
    expect(links[0]).toHaveAttribute('target', '_blank');
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer');
    // 열 수 없는 주소 · 삭제된 저장물은 제목만 보이고, 주소 없는 <a> 로도 그리지 않는다
    expect(screen.getByText('위험한 주소').closest('a')).toBeNull();
    expect(screen.getByText(CHAT_COPY.deletedItem).closest('a')).toBeNull();
  });

  it('답변에 쓴 저장물이 하나도 없으면 답변 글만 보인다', () => {
    renderScreen({
      messages: [
        question,
        buildMessage({
          content: '답변 글',
          references: [buildReference({ title: '쓰지 않은 것', cited: false })],
        }),
      ],
    });

    expect(screen.getByText('답변 글')).toBeInTheDocument();
    expect(screen.queryByText('쓰지 않은 것')).not.toBeInTheDocument();
  });

  it('관련 저장물을 누르면 그 저장물과 누른 답변의 id 로 원문 열기(S-4)를 부른다', async () => {
    const { user } = renderScreen({
      messages: [
        question,
        buildMessage({
          id: 7,
          references: [buildReference({ savedItemId: 9, title: '쓴 것' })],
        }),
      ],
    });
    const link = screen.getByRole('link', { name: /쓴 것/ });
    // jsdom 은 새 탭 이동을 하지 못한다 — 이동만 막고 누른 일은 그대로 둔다
    link.addEventListener('click', (event) => event.preventDefault());
    await user.click(link);

    expect(mutations.openOriginal.mutate).toHaveBeenCalledWith({
      savedItemId: 9,
      messageId: 7,
    });
  });

  it('관련 저장물을 휠 클릭으로 열어도 원문 열기(S-4)를 부르고, 오른쪽 클릭에는 부르지 않는다', async () => {
    const { user } = renderScreen({
      messages: [
        question,
        buildMessage({
          id: 7,
          references: [buildReference({ savedItemId: 9, title: '쓴 것' })],
        }),
      ],
    });
    const link = screen.getByRole('link', { name: /쓴 것/ });

    await user.pointer({ keys: '[MouseRight]', target: link });
    expect(mutations.openOriginal.mutate).not.toHaveBeenCalled();

    await user.pointer({ keys: '[MouseMiddle]', target: link });
    expect(mutations.openOriginal.mutate).toHaveBeenCalledExactlyOnceWith({
      savedItemId: 9,
      messageId: 7,
    });
  });

  it('이미지는 날짜 앞에 "이미지"를 붙이고, 원문 대신 어느 답변인지 담은 상세로 간다', () => {
    renderScreen({
      messages: [
        question,
        buildMessage({
          id: 7,
          references: [
            buildReference({
              savedItemId: 9,
              itemType: 'IMAGE',
              title: '온보딩 설계 체크리스트',
            }),
            buildReference({ savedItemId: 10, title: '링크' }),
          ],
        }),
      ],
    });

    const image = screen.getByRole('link', { name: /온보딩 설계 체크리스트/ });
    expect(image).toHaveTextContent('이미지 · 2026.11.20');
    expect(image).toHaveAttribute('href', chatItemRoute(9, 7));
    expect(image).not.toHaveAttribute('target');
    const link = screen.getByRole('link', { name: /^링크/ });
    expect(link).not.toHaveTextContent('이미지');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('제목 없이 온 관련 저장물도 응답을 받고 원문 주소를 제목 자리에 보인다', () => {
    // 응답 스키마를 거쳐 심는다 — 제목이 null 인 저장물을 스키마가 거부하면 대화 전체가 열리지 않는다
    const answer = messageSchema.parse(
      buildMessage({
        references: [
          buildReference({
            savedItemId: 55,
            title: null,
            originalUrl: 'https://example.com/no-title',
          }),
        ],
      }),
    );
    renderScreen({ messages: [question, answer] });

    expect(
      screen.getByRole('link', { name: /https:\/\/example\.com\/no-title/ }),
    ).toBeInTheDocument();
  });

  it('정리 중인 저장물이 있으면 마지막 답변 아래에 안내를 붙인다', () => {
    renderScreen({
      messages: [question, buildMessage()],
      latest: { hasProcessingItems: true },
    });
    expect(screen.getByText(CHAT_COPY.processingNotice)).toBeInTheDocument();
  });
});

describe('실패 (CHAT-06)', () => {
  it('그 밖의 오류는 [다시 시도하기]로 그 답변을 다시 묻는다', async () => {
    const { user } = renderScreen({
      messages: [
        question,
        buildMessage({
          status: 'FAILED',
          failCode: 'ERROR',
          retryable: true,
          content: '',
        }),
      ],
    });
    expect(screen.getByText(CHAT_COPY.answerFailed)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: CHAT_COPY.retry }));
    expect(mutations.retry.mutate).toHaveBeenCalledWith(2, expect.anything());
  });

  it('하루 사용량 초과는 안내만 보이고 [다시 시도하기]가 없다', () => {
    renderScreen({
      messages: [
        question,
        buildMessage({
          status: 'FAILED',
          failCode: 'LIMIT_EXCEEDED',
          content: '',
        }),
      ],
    });
    expect(screen.getByText(CHAT_COPY.limitExceeded)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: CHAT_COPY.retry }),
    ).not.toBeInTheDocument();
  });

  it('보내지 못한 질문은 실패 안내와 [다시 시도하기]로 같은 질문을 다시 보낸다', async () => {
    mutations.send = mutationDouble({
      isError: true,
      error: new QuestionNotSentError('회의록 템플릿', new Error('끊김')),
    });
    const { user } = renderScreen();
    expect(screen.getByText('회의록 템플릿')).toBeInTheDocument();
    expect(screen.getByText(CHAT_COPY.answerFailed)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: CHAT_COPY.retry }));
    expect(mutations.send.mutate).toHaveBeenCalledWith(
      '회의록 템플릿',
      expect.anything(),
    );
  });

  it('보내지 못한 첫 질문을 다시 보내는 동안 질문은 남고 실패 안내만 빠진다 — 인사 화면으로 돌아가지 않는다', async () => {
    mutations.send = mutationDouble({
      isError: true,
      error: new QuestionNotSentError('회의록 템플릿', new Error('끊김')),
    });
    // 다시 보내면 실패가 지워지고 응답을 기다린다
    mutations.send.mutate.mockImplementation(() => {
      mutations.send = { ...mutationDouble(), isPending: true };
    });
    const { user } = renderScreen();

    await user.click(screen.getByRole('button', { name: CHAT_COPY.retry }));

    expect(screen.getByText('회의록 템플릿')).toBeInTheDocument();
    expect(screen.queryByText(CHAT_COPY.answerFailed)).not.toBeInTheDocument();
    expect(screen.queryByText(CHAT_COPY.greetingAsk)).not.toBeInTheDocument();
  });

  /** 보내지 못한 질문의 [다시 시도하기]가 `error` 로 끝나게 한다 — 실패는 요청이 끝난 뒤에 온다 */
  const resendFailsWith = (error: Error) => {
    mutations.send = mutationDouble({
      isError: true,
      error: new QuestionNotSentError('회의록 템플릿', new Error('끊김')),
    });
    mutations.send.mutate.mockImplementation(
      (_: string, options: { onError: (error: Error) => void }) => {
        mutations.send = mutationDouble({ isError: true, error });
        queueMicrotask(() => options.onError(error));
      },
    );
  };

  it('다시 보내기를 서버가 막으면(결과를 아는 실패) 질문은 보내지 못한 질문으로 남고 토스트는 없다', async () => {
    resendFailsWith(
      new ApiError({
        kind: 'http',
        message: '지금은 보낼 수 없어요.',
        url: '/chats/current/messages',
        status: 409,
        code: 'ANSWER_GENERATING',
      }),
    );
    const { user } = renderScreen();

    await user.click(screen.getByRole('button', { name: CHAT_COPY.retry }));

    await waitFor(() =>
      expect(screen.getByText(CHAT_COPY.answerFailed)).toBeInTheDocument(),
    );
    expect(screen.getByText('회의록 템플릿')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: CHAT_COPY.retry }),
    ).toBeInTheDocument();
    expect(screen.queryByText(CHAT_COPY.sendFailed)).not.toBeInTheDocument();
  });

  it('다시 보내기가 결과를 모르는 실패로 끝나면 저장됐을 수 있어 보내지 못한 질문으로 남기지 않고 토스트로 알린다', async () => {
    resendFailsWith(
      new ApiError({
        kind: 'network',
        message: '연결이 끊겼어요.',
        url: '/chats/current/messages',
        status: null,
        code: null,
      }),
    );
    const { user } = renderScreen();

    await user.click(screen.getByRole('button', { name: CHAT_COPY.retry }));

    await waitFor(() =>
      expect(screen.getByText(CHAT_COPY.sendFailed)).toBeInTheDocument(),
    );
    expect(screen.queryByText('회의록 템플릿')).not.toBeInTheDocument();
  });

  /** 앞 글이 뒤 글보다 위에 있나 */
  const isAbove = (upper: string, lower: string) =>
    Boolean(
      screen.getByText(upper).compareDocumentPosition(screen.getByText(lower)) &
      Node.DOCUMENT_POSITION_FOLLOWING,
    );

  it('보내지 못한 질문 뒤에 다른 질문을 보내면 앞의 실패 안내는 그 질문 위에 남고 [다시 시도하기]만 사라진다', async () => {
    mutations.send = mutationDouble({
      isError: true,
      error: new QuestionNotSentError('견적서 양식', new Error('끊김')),
    });
    const { user, queryClient } = renderScreen({
      messages: [question, buildMessage()],
    });
    // 다음 질문은 보내져 서버 대화 끝에 붙는다
    mutations.send.mutate.mockImplementation(() => {
      mutations.send = mutationDouble();
      queryClient.setQueryData(chatQueries.current().queryKey, {
        pages: [
          getCurrentChatSchema.parse({
            ...LATEST,
            messages: [
              question,
              buildMessage(),
              buildMessage({ id: 3, role: 'USER', content: '다음 질문' }),
              buildMessage({ id: 4, content: '두 번째 답' }),
            ],
          }),
        ],
        pageParams: [null],
      });
    });

    await user.type(input(), '다음 질문');
    await user.click(sendButton());

    expect(screen.getByText('견적서 양식')).toBeInTheDocument();
    expect(screen.getByText(CHAT_COPY.answerFailed)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: CHAT_COPY.retry }),
    ).not.toBeInTheDocument();
    expect(isAbove('견적서 양식', '다음 질문')).toBe(true);
    expect(isAbove(CHAT_COPY.answerFailed, '다음 질문')).toBe(true);
  });

  it('보내지 못한 질문이 쌓이면 안내는 모두 남고 [다시 시도하기]는 마지막 질문에만 있다', async () => {
    mutations.send = mutationDouble({
      isError: true,
      error: new QuestionNotSentError('견적서 양식', new Error('끊김')),
    });
    // 다음 질문도 보내지 못한다
    mutations.send.mutate.mockImplementation(() => {
      mutations.send = mutationDouble({
        isError: true,
        error: new QuestionNotSentError('다음 질문', new Error('끊김')),
      });
    });
    const { user } = renderScreen({ messages: [question, buildMessage()] });

    await user.type(input(), '다음 질문');
    await user.click(sendButton());

    expect(screen.getAllByText(CHAT_COPY.answerFailed)).toHaveLength(2);
    expect(isAbove('견적서 양식', '다음 질문')).toBe(true);
    await user.click(screen.getByRole('button', { name: CHAT_COPY.retry }));
    expect(mutations.send.mutate).toHaveBeenCalledWith(
      '다음 질문',
      expect.anything(),
    );
  });

  it('보내지 못한 질문 뒤에 보낸 질문을 서버가 막으면(결과를 아는 실패) 앞 질문이 다시 마지막이라 [다시 시도하기]가 돌아온다', async () => {
    mutations.send = mutationDouble({
      isError: true,
      error: new QuestionNotSentError('견적서 양식', new Error('끊김')),
    });
    const blocked = new ApiError({
      kind: 'http',
      message: '지금은 보낼 수 없어요.',
      url: '/chats/current/messages',
      status: 409,
      code: 'ANSWER_GENERATING',
    });
    mutations.send.mutate.mockImplementation(
      (_: string, options: { onError: (error: Error) => void }) => {
        mutations.send = mutationDouble({ isError: true, error: blocked });
        queueMicrotask(() => options.onError(blocked));
      },
    );
    const { user } = renderScreen({ messages: [question, buildMessage()] });

    await user.type(input(), '다음 질문');
    await user.click(sendButton());

    await waitFor(() => expect(input()).toHaveValue('다음 질문'));
    expect(screen.getAllByText(CHAT_COPY.answerFailed)).toHaveLength(1);
    // 막힌 다음 질문의 실패는 앞 질문의 안내와 따로 토스트로 알린다
    expect(screen.getByText(CHAT_COPY.sendFailed)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: CHAT_COPY.retry }));
    expect(mutations.send.mutate).toHaveBeenLastCalledWith(
      '견적서 양식',
      expect.anything(),
    );
  });

  it('보내는 동안 다음 질문을 써 두었는데 서버가 막으면, 쓴 글은 두고 막힌 질문을 보내지 못한 질문으로 남긴다', async () => {
    let block: (error: unknown) => void = () => {};
    mutations.send.mutate.mockImplementation(
      (_: string, options: { onError: (error: unknown) => void }) => {
        block = options.onError;
      },
    );
    const { user } = renderScreen({ messages: [question, buildMessage()] });
    await user.type(input(), '견적서 양식');
    await user.click(sendButton());
    await user.type(input(), '다음 질문');

    act(() =>
      block(
        new ApiError({
          kind: 'http',
          message: '지금은 보낼 수 없어요.',
          url: '/chats/current/messages',
          status: 409,
          code: 'ANSWER_GENERATING',
        }),
      ),
    );

    expect(await screen.findByText('견적서 양식')).toBeInTheDocument();
    expect(input()).toHaveValue('다음 질문');
    await user.click(screen.getByRole('button', { name: CHAT_COPY.retry }));
    expect(mutations.send.mutate).toHaveBeenLastCalledWith(
      '견적서 양식',
      expect.anything(),
    );
  });

  it('실패 답변 뒤에 보내지 못한 질문이 있으면 [다시 시도하기]는 마지막인 보내지 못한 질문에만 있다', async () => {
    mutations.send = mutationDouble({
      isError: true,
      error: new QuestionNotSentError('견적서 양식', new Error('끊김')),
    });
    const { user } = renderScreen({
      messages: [
        question,
        buildMessage({
          status: 'FAILED',
          failCode: 'ERROR',
          retryable: true,
          content: '',
        }),
      ],
    });

    expect(screen.getAllByText(CHAT_COPY.answerFailed)).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: CHAT_COPY.retry }));
    expect(mutations.send.mutate).toHaveBeenCalledWith(
      '견적서 양식',
      expect.anything(),
    );
    expect(mutations.retry.mutate).not.toHaveBeenCalled();
  });

  it('결과를 대화에 그릴 수 없는 실패는 입력창 위 토스트로 알린다', () => {
    mutations.retry = mutationDouble({ isError: true });
    renderScreen();
    expect(screen.getByText(CHAT_COPY.tryAgainLater)).toBeInTheDocument();
  });

  it('새 대화를 시작하지 못하면 무엇이 실패했는지 토스트로 알린다', () => {
    mutations.newChat = mutationDouble({ isError: true });
    renderScreen();
    expect(screen.getByText(CHAT_COPY.newChatFailed)).toBeInTheDocument();
  });

  it('실패 토스트는 다 보이면 그 실패를 내려 저절로 사라진다', async () => {
    const newChat = mutationDouble({ isError: true });
    mutations.newChat = newChat;
    renderScreen();

    // 시안 시간 1.5초 + 퇴장 160ms
    await waitFor(() => expect(newChat.reset).toHaveBeenCalledOnce(), {
      timeout: 3_000,
    });
  });

  /** 앞 메시지 받기가 실패한 상태로 만든다 — 맨 위 스크롤로 다시 받는 흐름은 목록 시험이 본다 */
  const failOlderLoad = (
    queryClient: ReturnType<typeof renderScreen>['queryClient'],
  ) => {
    const query = queryClient
      .getQueryCache()
      .find({ queryKey: chatQueries.current().queryKey });
    if (query === undefined) throw new Error('대화를 심지 않았다');
    act(() =>
      query.setState({
        status: 'error',
        error: new Error('끊김'),
        errorUpdateCount: query.state.errorUpdateCount + 1,
        fetchMeta: { fetchMore: { direction: 'forward' } },
      }),
    );
  };

  it('앞 메시지 받기 실패 토스트는 다른 탭에 갔다 돌아오면 닫혀 있고, 다시 받다 또 실패하면 다시 뜬다', async () => {
    const { queryClient, show } = renderScreen({
      messages: [question, buildMessage()],
    });
    failOlderLoad(queryClient);
    expect(await screen.findByText(CHAT_COPY.olderFailed)).toBeInTheDocument();

    show('hidden');
    show('visible');
    expect(screen.queryByText(CHAT_COPY.olderFailed)).not.toBeInTheDocument();

    failOlderLoad(queryClient);
    expect(await screen.findByText(CHAT_COPY.olderFailed)).toBeInTheDocument();
  });
});

describe('⋯ 메뉴 (CHAT-07)', () => {
  it('하루 질문 한도를 보이고, 확인 창을 거쳐 새 대화를 시작한다', async () => {
    const { user } = renderScreen({ messages: [question, buildMessage()] });
    await user.click(screen.getByRole('button', { name: CHAT_COPY.moreLabel }));
    expect(screen.getByText('5/30')).toBeInTheDocument();

    await user.click(
      screen.getByRole('menuitem', { name: CHAT_COPY.startNewChat }),
    );
    const dialog = screen.getByRole('dialog', {
      name: CHAT_COPY.newChatConfirmTitle,
    });
    expect(mutations.newChat.mutate).not.toHaveBeenCalled();
    await user.click(
      within(dialog).getByRole('button', { name: CHAT_COPY.startNewChat }),
    );
    expect(mutations.newChat.mutate).toHaveBeenCalledOnce();
  });

  it('답변을 만드는 동안은 [새 대화 시작하기]가 꺼져 있다', async () => {
    const { user } = renderScreen({
      messages: [question, buildMessage({ status: 'GENERATING', content: '' })],
    });
    await user.click(screen.getByRole('button', { name: CHAT_COPY.moreLabel }));
    expect(
      screen.getByRole('menuitem', { name: CHAT_COPY.startNewChat }),
    ).toBeDisabled();
  });
});

describe('외부 AI 전송 동의 철회 (COMMON-03)', () => {
  const failed = buildMessage({
    status: 'FAILED',
    failCode: 'ERROR',
    retryable: true,
    content: '',
  });
  const withdrawn = { aiTransferAgreed: false };

  it('이전 대화는 보이고, 입력창은 꺼지며 위에 안내와 [다시 동의하기]가 있다', () => {
    renderScreen({ messages: [question, buildMessage()], me: withdrawn });
    expect(screen.getByText('찾았어요.')).toBeInTheDocument();
    expect(
      screen.getByText(CHAT_COPY.consentWithdrawnNotice),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', {
        name: CHAT_COPY.consentWithdrawnPlaceholder,
      }),
    ).toBeDisabled();
    expect(sendButton()).toBeDisabled();
  });

  it('[다시 동의하기]는 이 화면에서 다시 동의 창을 띄운다', async () => {
    const { user } = renderScreen({ me: withdrawn });
    await user.click(screen.getByRole('button', { name: REAGREE_LABEL }));
    expect(
      screen.getByRole('dialog', { name: AI_REAGREE_COPY.title }),
    ).toBeInTheDocument();
  });

  it('[다시 시도하기]는 숨기지 않고, 누르면 다시 묻지 않고 동의 창을 띄운다 — [동의하기]로 다른 창 없이 바로 동의한다', async () => {
    const { user } = renderScreen({
      messages: [question, failed],
      me: withdrawn,
    });
    await user.click(screen.getByRole('button', { name: CHAT_COPY.retry }));
    expect(mutations.retry.mutate).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog', { name: CONSENT_REQUIRED_TITLE });
    await user.click(
      within(dialog).getByRole('button', { name: AI_REAGREE_COPY.confirm }),
    );
    expect(mutations.agree.mutate).toHaveBeenCalledWith(
      ['AI_TRANSFER'],
      expect.anything(),
    );
    expect(
      screen.queryByRole('dialog', { name: AI_REAGREE_COPY.title }),
    ).not.toBeInTheDocument();
  });

  const blocked = new ApiError({
    kind: 'http',
    url: '/api/v1/chats/current/messages/2/retry',
    status: 403,
    code: 'AUTH_TERMS_AGREEMENT_REQUIRED',
    message: '동의가 필요해요.',
  });

  it('철회로 막힌 실패(403)는 토스트 대신 철회 안내가 알린다', () => {
    mutations.retry = mutationDouble({ isError: true, error: blocked });
    renderScreen({ me: withdrawn });
    expect(screen.queryByText(CHAT_COPY.tryAgainLater)).not.toBeInTheDocument();
  });

  it('철회가 아닌데 같은 403(필수 약관 동의가 남음)이면 토스트를 띄운다', () => {
    mutations.retry = mutationDouble({ isError: true, error: blocked });
    renderScreen();
    expect(screen.getByText(CHAT_COPY.tryAgainLater)).toBeInTheDocument();
  });
});
