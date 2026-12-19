// 잡으려는 실패: 답변 글 · 원문 주소 · 버튼 켜짐 판단, 보내기 실패 가르기 · 다시 부르기 상한 · 대화 캐시 고치기가
// 스펙(PRD 4-4 · 채팅 API)과 다르게 나뉘는 것 — 진짜 서버로는 만들기 어렵고 틀려도 화면이 조용히 어긋나는 분기들이다. 입력칸 문구가 돌아와도 같은 것으로 되풀이되는 것(#332)
import type { InfiniteData } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { getMessageSchema } from '@/features/chat/api/get-message.schema';
import {
  answerPollAction,
  appendSentMessages,
  canRetryAnswer,
  canSendQuestion,
  canStartNewChat,
  findGeneratingMessage,
  flattenMessages,
  hasPollAttemptsLeft,
  hasQuestionAfter,
  isNearBottom,
  isSendableQuestion,
  isUnknownOutcome,
  MAX_QUESTION_LENGTH,
  parseAnswerContent,
  pickPlaceholder,
  pollAttempts,
  replaceMessageIn,
  settledAnswerPollAction,
  shouldFollowTail,
  shouldPollAnswer,
  shouldShowProcessingNotice,
  splitReferences,
  toChatView,
} from '@/features/chat/utils';
import { ApiError } from '@/lib/api/api-error';
import type {
  ChatMessage,
  DailyLimit,
  Reference,
} from '@/lib/api/chat-message.schema';
import type { CurrentChatPage } from '@/lib/api/get-current-chat.schema';
import { markHasSavedItems } from '@/lib/query/item-cache';

type SavedReference = Extract<Reference, { deleted: false }>;

function buildMessage(overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: 1,
    role: 'ASSISTANT',
    status: 'DONE',
    content: '답변',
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
    deleted: false,
    title: '노션 회의록 템플릿',
    savedAt: '2026-11-20T01:00:00Z',
    originalUrl: 'https://example.com/notion',
    cited: true,
    memoOnly: false,
    ...overrides,
  };
}

function buildLimit(used: number): DailyLimit {
  return { used, limit: 30, resetAt: '2026-12-12T15:00:00Z' };
}

function buildPage(overrides: Partial<CurrentChatPage> = {}): CurrentChatPage {
  return {
    chatId: 7,
    hasSavedItems: true,
    hasProcessingItems: false,
    dailyLimit: buildLimit(0),
    messages: [],
    hasMore: false,
    ...overrides,
  };
}

function buildChat(
  pages: CurrentChatPage[],
): InfiniteData<CurrentChatPage, number | null> {
  return {
    pages,
    pageParams: pages.map((_, index) => (index === 0 ? null : index)),
  };
}

const question = buildMessage({ id: 1, role: 'USER', content: '질문' });
const generating = buildMessage({ id: 2, status: 'GENERATING', content: '' });
const failed = buildMessage({
  id: 2,
  status: 'FAILED',
  failCode: 'ERROR',
  retryable: true,
  content: '',
});

describe('대화 스크롤', () => {
  it('맨 아래에서 24 안이면 맨 아래로 본다', () => {
    expect(
      isNearBottom({ scrollTop: 476, scrollHeight: 1000, clientHeight: 500 }),
    ).toBe(true);
    expect(
      isNearBottom({ scrollTop: 475, scrollHeight: 1000, clientHeight: 500 }),
    ).toBe(false);
  });

  it('맨 아래에 있었으면 따라 내려간다', () => {
    expect(
      shouldFollowTail({ wasAtBottom: true, previousLastId: 2, lastId: 2 }),
    ).toBe(true);
  });

  it('위로 올려 읽는 중에 같은 답변이 도착하면 따라가지 않는다 — ↓ 버튼', () => {
    expect(
      shouldFollowTail({ wasAtBottom: false, previousLastId: 2, lastId: 2 }),
    ).toBe(false);
  });

  it('위로 올려 읽는 중이어도 새 질문을 보내 마지막 메시지가 바뀌면 따라간다', () => {
    expect(
      shouldFollowTail({ wasAtBottom: false, previousLastId: 2, lastId: 4 }),
    ).toBe(true);
  });
});

describe('toChatView', () => {
  it('한도 · 저장물 값은 첫 쪽(가장 최근)에서, 메시지는 오래된 쪽부터 편다', () => {
    const older = buildPage({
      dailyLimit: buildLimit(1),
      messages: [question],
    });
    const latest = buildPage({
      dailyLimit: buildLimit(3),
      messages: [generating],
    });

    expect(toChatView(buildChat([latest, older]))).toEqual({
      latest,
      messages: [question, generating],
    });
  });

  it('첫 쪽이 없으면 조회 실패로 던진다 — 빈 대화로 그리지 않는다', () => {
    expect(() => toChatView(buildChat([]))).toThrow();
  });
});

describe('parseAnswerContent', () => {
  it('굵게 · 목록 · 줄바꿈을 나누고, 빈 줄은 문단을 나눈다', () => {
    expect(
      parseAnswerContent(
        '**찾은 정보 2개예요.**\n둘째 줄\n\n- 첫 **항목**\n- 둘째 항목\n끝',
      ),
    ).toEqual([
      {
        kind: 'paragraph',
        lines: [
          [{ text: '찾은 정보 2개예요.', bold: true }],
          [{ text: '둘째 줄', bold: false }],
        ],
      },
      {
        kind: 'list',
        items: [
          [
            { text: '첫 ', bold: false },
            { text: '항목', bold: true },
          ],
          [{ text: '둘째 항목', bold: false }],
        ],
      },
      { kind: 'paragraph', lines: [[{ text: '끝', bold: false }]] },
    ]);
  });

  it('짝이 없는 ** 와 HTML · 링크 표시는 해석하지 않고 글자 그대로 둔다', () => {
    expect(
      parseAnswerContent(
        '<img src=x onerror=alert(1)> [링크](https://a.b) **열림',
      ),
    ).toEqual([
      {
        kind: 'paragraph',
        lines: [
          [
            {
              text: '<img src=x onerror=alert(1)> [링크](https://a.b) **열림',
              bold: false,
            },
          ],
        ],
      },
    ]);
  });

  it('빈 글은 그릴 것이 없다', () => {
    expect(parseAnswerContent('')).toEqual([]);
  });
});

describe('대화 상태 판단', () => {
  it('여러 쪽은 오래된 쪽부터 편다 — 첫 쪽이 가장 최근이다', () => {
    const latest = { messages: [buildMessage({ id: 3 })] };
    const older = {
      messages: [buildMessage({ id: 1 }), buildMessage({ id: 2 })],
    };
    const page = {
      chatId: 7,
      hasSavedItems: true,
      hasProcessingItems: false,
      hasMore: false,
      dailyLimit: { used: 0, limit: 30, resetAt: '2026-12-12T15:00:00Z' },
    };
    expect(
      flattenMessages([
        { ...page, ...latest },
        { ...page, ...older },
      ]).map((message) => message.id),
    ).toEqual([1, 2, 3]);
  });

  it('답변을 기다리는 동안에는 보내기 · 새 대화를 막는다', () => {
    const messages = [question, generating];
    expect(findGeneratingMessage(messages)).toMatchObject({ id: 2 });
    expect(canSendQuestion({ hasSavedItems: true }, messages)).toBe(false);
    expect(canStartNewChat(messages)).toBe(false);
  });

  it('저장물이 0개면 보내기를 막는다', () => {
    expect(canSendQuestion({ hasSavedItems: false }, [])).toBe(false);
    expect(canSendQuestion({ hasSavedItems: true }, [])).toBe(true);
  });

  it('다시 묻기는 retryable 이고 마지막 메시지일 때만', () => {
    expect(canRetryAnswer(failed, [question, failed])).toBe(true);

    const nextQuestion = buildMessage({ id: 3, role: 'USER' });
    expect(canRetryAnswer(failed, [question, failed, nextQuestion])).toBe(
      false,
    );

    const limitExceeded = {
      ...failed,
      failCode: 'LIMIT_EXCEEDED' as const,
      retryable: false,
    };
    expect(canRetryAnswer(limitExceeded, [question, limitExceeded])).toBe(
      false,
    );
  });

  it('정리 중 안내는 정리 중인 저장물이 있고 마지막이 완료된 답변일 때만', () => {
    const done = buildMessage({ id: 2 });
    const processing = { hasProcessingItems: true };
    expect(shouldShowProcessingNotice(processing, [question, done])).toBe(true);
    expect(shouldShowProcessingNotice(processing, [question, generating])).toBe(
      false,
    );
    expect(shouldShowProcessingNotice(processing, [question, failed])).toBe(
      false,
    );
    expect(shouldShowProcessingNotice(processing, [])).toBe(false);
    expect(
      shouldShowProcessingNotice({ hasProcessingItems: false }, [
        question,
        done,
      ]),
    ).toBe(false);
  });

  it('보낸 질문이 서버에 저장됐는지는 앞서 본 마지막 메시지 뒤의 질문으로 본다', () => {
    const answer = buildMessage({ id: 2 });
    expect(hasQuestionAfter([question, answer], null)).toBe(true);
    expect(hasQuestionAfter([question, answer], 2)).toBe(false);
    expect(
      hasQuestionAfter(
        [question, answer, buildMessage({ id: 3, role: 'USER' })],
        2,
      ),
    ).toBe(true);
    expect(hasQuestionAfter([], null)).toBe(false);
  });
});

describe('입력칸 문구', () => {
  const options = ['가', '나', '다'] as const;

  it('지금 문구는 빼고 나머지에서 고른다', () => {
    expect(pickPlaceholder(options, '가', () => 0)).toBe('나');
    expect(pickPlaceholder(options, '가', () => 0.99)).toBe('다');
  });

  it('처음엔 모든 문구에서 고른다', () => {
    expect(pickPlaceholder(options, null, () => 0)).toBe('가');
    expect(pickPlaceholder(options, null, () => 0.99)).toBe('다');
  });
});

describe('질문 · 관련 저장물', () => {
  it('질문은 앞뒤 공백을 뺀 1 ~ 500자만 보낼 수 있다', () => {
    expect(isSendableQuestion('   ')).toBe(false);
    expect(isSendableQuestion(` ${'가'.repeat(MAX_QUESTION_LENGTH)} `)).toBe(
      true,
    );
    expect(isSendableQuestion('가'.repeat(MAX_QUESTION_LENGTH + 1))).toBe(
      false,
    );
  });

  it('관련 저장물은 순서를 지키며 답변에 쓴 것과 관련 자료로 나뉜다', () => {
    const first = buildReference({ savedItemId: 1, cited: false });
    const second = buildReference({ savedItemId: 2, cited: true });
    const third = buildReference({ savedItemId: 3, cited: false });
    expect(splitReferences([first, second, third])).toEqual({
      cited: [second],
      related: [first, third],
    });
  });
});

describe('보내기 실패 가르기', () => {
  const URL = '/api/v1/chats/current/messages';

  it('연결 끊김 · 시간 초과 · 서버 오류(5xx)만 저장 여부를 모르는 실패다 — 이때만 대화를 다시 받아 확인한다', () => {
    expect(
      isUnknownOutcome(ApiError.fromNetwork(new TypeError('끊김'), URL)),
    ).toBe(true);
    expect(
      isUnknownOutcome(
        ApiError.fromNetwork(new DOMException('늦음', 'TimeoutError'), URL),
      ),
    ).toBe(true);
    expect(
      isUnknownOutcome(
        ApiError.fromResponse(502, { code: 'INTERNAL', message: 'x' }, URL),
      ),
    ).toBe(true);
    expect(
      isUnknownOutcome(
        ApiError.fromResponse(
          409,
          { code: 'CHAT_ANSWER_IN_PROGRESS', message: 'x' },
          URL,
        ),
      ),
    ).toBe(false);
    expect(
      isUnknownOutcome(
        ApiError.fromNetwork(new DOMException('떠남', 'AbortError'), URL),
      ),
    ).toBe(false);
    expect(isUnknownOutcome(new Error('모르는 오류'))).toBe(false);
  });
});

describe('답변 다시 부르기 상한', () => {
  const MAX = 20;

  it('부른 횟수는 성공과 실패를 더한다 — 첫 응답이 실패해도 센다', () => {
    expect(pollAttempts(undefined)).toBe(0);
    expect(pollAttempts({ dataUpdateCount: 2, errorUpdateCount: 1 })).toBe(3);
  });

  it('상한에 닿으면 더 부르지 않는다', () => {
    expect(hasPollAttemptsLeft(MAX - 1, MAX)).toBe(true);
    expect(hasPollAttemptsLeft(MAX, MAX)).toBe(false);
  });
});

describe('답변을 한 번 받은 뒤 할 일', () => {
  const MAX = 20;
  const URL = '/api/v1/chats/current/messages/2';
  const answerOf = (message: ChatMessage) => ({
    kind: 'answer' as const,
    result: getMessageSchema.parse({
      message,
      dailyLimit: buildLimit(1),
      hasProcessingItems: false,
    }),
  });
  const errorOf = (error: unknown) => ({ kind: 'error' as const, error });
  const notFound = ApiError.fromResponse(
    404,
    { code: 'NOT_FOUND', message: 'x' },
    URL,
  );
  const disconnected = ApiError.fromNetwork(new TypeError('끊김'), URL);

  it('끝난 답변(완료 · 실패)은 마지막 시도가 아니어도 대화의 그 자리에 넣는다', () => {
    const done = answerOf(buildMessage({ id: 2 }));
    expect(answerPollAction(done, 1, MAX)).toEqual({
      kind: 'replace',
      result: done.result,
    });
    expect(answerPollAction(answerOf(failed), MAX, MAX).kind).toBe('replace');
  });

  it('아직 만드는 중이면 상한의 마지막 시도에서만 대화를 다시 받는다', () => {
    expect(answerPollAction(answerOf(generating), MAX - 1, MAX).kind).toBe(
      'none',
    );
    expect(answerPollAction(answerOf(generating), MAX, MAX).kind).toBe(
      'refetchChat',
    );
  });

  it('404(다른 곳에서 대화를 비움)면 상한 전이라도 대화를 다시 받는다', () => {
    expect(answerPollAction(errorOf(notFound), 1, MAX).kind).toBe(
      'refetchChat',
    );
  });

  it('다른 실패는 다음 부르기를 기다리고, 마지막 시도에서 실패하면 대화를 다시 받는다', () => {
    expect(answerPollAction(errorOf(disconnected), MAX - 1, MAX).kind).toBe(
      'none',
    );
    expect(answerPollAction(errorOf(disconnected), MAX, MAX).kind).toBe(
      'refetchChat',
    );
  });

  it('쿼리 상태로 볼 때, 앞서 받은 답변이 남아 있어도 마지막 결과가 실패면 실패로 본다', () => {
    const state = {
      status: 'error' as const,
      data: answerOf(generating).result,
      error: notFound,
      dataUpdateCount: 1,
      errorUpdateCount: 1,
    };
    expect(settledAnswerPollAction(state, MAX).kind).toBe('refetchChat');
  });

  it('쿼리 상태로 볼 때, 시도 횟수는 성공과 실패를 더해 상한과 비교한다', () => {
    const state = {
      status: 'success' as const,
      data: answerOf(generating).result,
      error: null,
      dataUpdateCount: MAX - 1,
      errorUpdateCount: 1,
    };
    expect(settledAnswerPollAction(state, MAX).kind).toBe('refetchChat');
    expect(
      settledAnswerPollAction({ ...state, errorUpdateCount: 0 }, MAX).kind,
    ).toBe('none');
  });

  it('아직 받은 것이 없으면 할 일이 없다', () => {
    const state = {
      status: 'pending' as const,
      data: undefined,
      error: null,
      dataUpdateCount: 0,
      errorUpdateCount: 0,
    };
    expect(settledAnswerPollAction(state, MAX).kind).toBe('none');
  });
});

describe('답변 다시 부르기 멈춤', () => {
  const MAX = 20;
  const resultOf = (message: ChatMessage) =>
    getMessageSchema.parse({
      message,
      dailyLimit: buildLimit(1),
      hasProcessingItems: false,
    });

  it('끝난 답변을 받으면 상한 전이라도 멈춘다', () => {
    expect(
      shouldPollAnswer(
        { data: resultOf(failed), dataUpdateCount: 1, errorUpdateCount: 0 },
        MAX,
      ),
    ).toBe(false);
  });

  it('첫 응답이 실패해 받은 답변이 없어도 상한까지 다시 부른다', () => {
    expect(
      shouldPollAnswer(
        { data: undefined, dataUpdateCount: 0, errorUpdateCount: 1 },
        MAX,
      ),
    ).toBe(true);
    expect(
      shouldPollAnswer(
        { data: undefined, dataUpdateCount: 0, errorUpdateCount: MAX },
        MAX,
      ),
    ).toBe(false);
  });

  it('만드는 중이면 상한까지 다시 부른다', () => {
    const data = resultOf(generating);
    expect(
      shouldPollAnswer(
        { data, dataUpdateCount: MAX - 1, errorUpdateCount: 0 },
        MAX,
      ),
    ).toBe(true);
    expect(
      shouldPollAnswer(
        { data, dataUpdateCount: MAX, errorUpdateCount: 0 },
        MAX,
      ),
    ).toBe(false);
  });
});

describe('대화 캐시 고치기', () => {
  it('보낸 질문 · 답변은 첫 쪽(가장 최근) 끝에 붙고, 한도 · 정리 중 · 대화 id 도 그 쪽에서 바뀐다', () => {
    const older = buildPage({
      messages: [buildMessage({ id: 1, role: 'USER' })],
    });
    const latest = buildPage({
      chatId: null,
      messages: [buildMessage({ id: 5 })],
    });
    const asked = buildMessage({ id: 6, role: 'USER', content: '질문' });
    const answer = buildMessage({ id: 7, status: 'GENERATING', content: '' });

    const next = appendSentMessages(buildChat([latest, older]), {
      chatId: 7,
      question: asked,
      answer,
      dailyLimit: buildLimit(1),
      hasProcessingItems: true,
    });

    expect(next).toMatchObject({
      pages: [
        {
          chatId: 7,
          dailyLimit: { used: 1 },
          hasProcessingItems: true,
          messages: [latest.messages[0], asked, answer],
        },
        older,
      ],
    });
  });

  it('다시 묻기 · 도착한 답변은 같은 id 자리에서 바뀌고(앞 쪽에 있어도), 한도 · 정리 중은 첫 쪽에서 바뀐다', () => {
    const failedAnswer = buildMessage({
      id: 2,
      status: 'FAILED',
      failCode: 'ERROR',
      retryable: true,
    });
    const latest = buildPage({
      messages: [buildMessage({ id: 3 })],
      hasProcessingItems: true,
    });
    const older = buildPage({
      messages: [buildMessage({ id: 1, role: 'USER' }), failedAnswer],
    });
    const answered = buildMessage({ id: 2, content: '**찾았어요.**' });

    const next = replaceMessageIn(buildChat([latest, older]), {
      message: answered,
      dailyLimit: buildLimit(4),
      hasProcessingItems: false,
    });

    expect(next).toMatchObject({
      pages: [
        {
          dailyLimit: { used: 4 },
          hasProcessingItems: false,
          messages: latest.messages,
        },
        {
          dailyLimit: older.dailyLimit,
          messages: [older.messages[0], answered],
        },
      ],
    });
  });

  it('링크를 새로 저장하면 첫 쪽이 저장물이 있는 것으로 바뀌고, 앞 쪽 · 메시지는 그대로다', () => {
    const latest = buildPage({
      hasSavedItems: false,
      messages: [buildMessage({ id: 3 })],
    });
    const older = buildPage({ hasSavedItems: false });

    expect(markHasSavedItems(buildChat([latest, older]))).toMatchObject({
      pages: [{ hasSavedItems: true, messages: latest.messages }, older],
    });
    expect(markHasSavedItems(undefined)).toBeUndefined();
  });

  it('대화를 아직 못 받았으면 그대로 둔다', () => {
    expect(
      replaceMessageIn(undefined, {
        message: buildMessage(),
        dailyLimit: buildLimit(0),
        hasProcessingItems: false,
      }),
    ).toBeUndefined();
  });
});
