import { useCallback, useEffect } from 'react';

import {
  hashKey,
  infiniteQueryOptions,
  isCancelledError,
  onlineManager,
  type QueryClient,
  type QueryFunctionContext,
  type QueryKey,
  queryOptions,
  skipToken,
  useQueryClient,
} from '@tanstack/react-query';

import type { MessageResult } from '@/features/chat/api/get-message.schema';
import type { SendMessageResult } from '@/features/chat/api/send-message.schema';
import {
  getCurrentChat,
  getMessage,
  openItem,
  retryMessage,
  sendMessage,
  startNewChat,
} from '@/features/chat/chat-api';
import {
  appendSentMessages,
  flattenMessages,
  hasQuestionAfter,
  isUnknownOutcome,
  lastMessageId,
  replaceMessageIn,
  settledAnswerPollAction,
  shouldPollAnswer,
} from '@/features/chat/utils';
import { syncOpenedCollectionItem } from '@/lib/query/collection-cache';
import { invalidateCurrentChat } from '@/lib/query/item-cache';
import { chatKeys } from '@/lib/query/item-cache-keys';
import { useSingleFlightMutation } from '@/lib/query/useSingleFlightMutation';

// 채팅 조회 팩토리 · 뮤테이션 훅 — 서버 호출은 chat-api.ts, 판단 · 캐시 바꾸기 규칙은 utils.ts 에 있다.
// 여기는 쿼리 키, 다시 부르는 간격, 받은 값을 대화 캐시에 넣는 일만 한다.
// 조회는 화면이 바로 부른다 — 대화는 `useSuspenseInfiniteQuery(chatQueries.current())`,
// 답변 기다리기는 `useQuery(chatQueries.message(id))` + `useApplyPolledAnswer(id)` (C-23 · C-26 · C-17 예외)

/** 답변을 기다리는 동안 C-3 을 다시 부르는 간격. 스펙은 "2~3초마다" */
export const ANSWER_POLL_INTERVAL_MS = 2_000;

/**
 * 답변을 기다리는 최대 시간. 서버는 30초가 지나면 C-1 · C-3 을 읽는 순간 FAILED 로 준다 —
 * 그래도 못 받으면(연결이 계속 끊김) 여기서 멈추고 대화를 다시 받는다. 서버 제안 35~40초 (서버 답변 12/2 3번)
 */
export const ANSWER_POLL_LIMIT_MS = 40_000;
const ANSWER_POLL_MAX_ATTEMPTS = ANSWER_POLL_LIMIT_MS / ANSWER_POLL_INTERVAL_MS;

/** 뮤테이션 키 — 진행 중인 같은 요청을 찾아 연타를 거른다(useSingleFlightMutation) */
const chatMutationKeys = {
  sendQuestion: ['chat', 'send-question'] as const,
  retryAnswer: ['chat', 'retry-answer'] as const,
  startNewChat: ['chat', 'start-new-chat'] as const,
  openOriginal: ['chat', 'open-original'] as const,
};

/** C-1 의 `before`. 첫 쪽(가장 최근)은 null */
type ChatPageParam = number | null;
const LATEST_PAGE: ChatPageParam = null;

export const chatQueries = {
  all: chatKeys.all,
  /** C-1 채팅 화면 불러오기. 첫 쪽이 가장 최근, `fetchNextPage` 가 더 앞의 메시지를 받는다 */
  current: () =>
    infiniteQueryOptions({
      queryKey: chatKeys.current,
      queryFn: ({
        pageParam,
        signal,
      }: QueryFunctionContext<QueryKey, ChatPageParam>) =>
        getCurrentChat({ before: pageParam, signal }),
      initialPageParam: LATEST_PAGE,
      getNextPageParam: (page) => {
        const [oldest] = page.messages;
        return page.hasMore && oldest !== undefined ? oldest.id : null;
      },
      // 링크 저장은 syncSavedItemToChat 에서 갱신한다. 가져오기 화면을 떠난 뒤에도 서버에서 정리가 끝날 수 있어,
      // 탭에 들어올 때 hasProcessingItems 를 다시 확인한다. 받는 동안은 받아 둔 대화를 그대로 보인다.
      staleTime: 0,
    }),
  /**
   * C-3 답변 하나 다시 불러오기. 만드는 중인 답변의 id 를 넘기면 끝날 때까지 다시 부른다.
   * 다시 들어왔을 때 마지막 답변이 GENERATING 이어도 같은 방법으로 이어 받는다 (W-04-1).
   * 기다릴 답변이 없으면 `null` — 키에 id 없이 조회를 끈다(C-23).
   * 받은 답변을 대화에 넣는 일은 `useApplyPolledAnswer` 가 한다 — queryFn 은 값만 돌려준다
   */
  message: (messageId: number | null) =>
    queryOptions({
      queryKey:
        messageId === null
          ? [...chatQueries.all, 'message']
          : [...chatQueries.all, 'message', messageId],
      queryFn:
        messageId === null
          ? skipToken
          : ({ signal }) => getMessage(messageId, signal),
      // 끝난 답변을 받았거나 상한에 닿으면 멈춘다. 실패는 횟수에만 센다
      refetchInterval: (query) =>
        shouldPollAnswer(query.state, ANSWER_POLL_MAX_ATTEMPTS)
          ? ANSWER_POLL_INTERVAL_MS
          : false,
      // 실패해도 2초 뒤 다음 부르기가 이어진다 — 앱 기본 재시도까지 받으면 상한(20번 ≈ 40초)이 재시도 시간만큼 늘고,
      // 마지막 시도에서 대화 다시 받기가 재시도마다 겹친다(시도 횟수는 재시도가 끝나야 오른다)
      retry: false,
      // 기다리는 동안은 늘 서버 값을 본다
      staleTime: 0,
      gcTime: 0,
    }),
};

// ── 대화 캐시 ─────────────────────────────────────────

// 받은 결과를 대화에 넣기 전에 진행 중인 대화 받기를 취소한다 — 탭에 들어오며 시작한 받기(staleTime 0)가
// 결과를 넣은 뒤에 도착하면 그 옛 응답이 방금 보낸 질문 · 만드는 중인 답변을 지워 기다리기가 멈춘다
async function replaceMessage(queryClient: QueryClient, result: MessageResult) {
  const { queryKey } = chatQueries.current();
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, (data) => replaceMessageIn(data, result));
}

async function appendSent(queryClient: QueryClient, result: SendMessageResult) {
  const { queryKey } = chatQueries.current();
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, (data) =>
    appendSentMessages(data, result),
  );
}

function cachedMessages(queryClient: QueryClient) {
  const data = queryClient.getQueryData(chatQueries.current().queryKey);
  return data === undefined ? [] : flattenMessages(data.pages);
}

// ── 답변 기다리기 ─────────────────────────────────────

/**
 * 기다리는 답변을 받을 때마다 대화 캐시에 반영한다 — 끝났으면 대화의 그 자리에 넣고(그러면 화면이 넘기는 id 가 null 이 되어 다시 부르기가 꺼진다),
 * 404 이거나 상한까지 못 끝났으면 대화를 다시 받는다. 화면이 `useQuery(chatQueries.message(id))` 옆에서 같은 id 로 부른다.
 *
 * 쿼리 캐시의 받음 · 실패 알림을 구독한다(C-18) — 렌더 · 효과가 다시 돌아도 한 번 받은 것은 한 번만 반영하려고.
 * 알림은 상태를 바꾼 뒤에 오므로 그 자리에서 읽는 상태가 방금 받은 결과다. 직접 넣은 값(`setQueryData`, `manual`) · 취소는 서버 응답이 아니라 건너뛴다.
 * 장부는 새 성공 응답만 말하지만 실패도 본다 — 답변 기다리기가 404 · 상한으로 끝나면 대화를 다시 받아야 "만드는 중"으로 남지 않는다
 */
export function useApplyPolledAnswer(messageId: number | null) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (messageId === null) return;
    const { queryKey } = chatQueries.message(messageId);
    const queryHash = hashKey(queryKey);
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.query.queryHash !== queryHash)
        return;
      if (event.action.type !== 'success' && event.action.type !== 'error')
        return;
      if (event.action.type === 'success' && event.action.manual === true)
        return;
      // 취소(창을 떠남 · 다시 부르기)는 서버 응답이 아니다 — 되돌려진 이전 상태로 한 번 더 반영하지 않게
      if (event.action.type === 'error' && isCancelledError(event.action.error))
        return;
      const state = queryClient.getQueryState(queryKey);
      if (state === undefined) return;
      const action = settledAnswerPollAction(state, ANSWER_POLL_MAX_ATTEMPTS);
      if (action.kind === 'replace')
        void replaceMessage(queryClient, action.result);
      else if (action.kind === 'refetchChat')
        void invalidateCurrentChat(queryClient);
    });
  }, [queryClient, messageId]);
}

// ── 변경 ─────────────────────────────────────────────

/**
 * 응답을 못 받아 질문이 저장됐는지 모를 때, C-1 로 확인해 보니 저장되지 않았다.
 * 이때만 같은 질문을 다시 보내도 된다 — 확인 없이 다시 보내면 같은 질문이 두 번 생긴다 (서버 답변 12/2 2번)
 */
export class QuestionNotSentError extends Error {
  readonly content: string;

  constructor(content: string, cause: unknown) {
    super('질문을 보내지 못했어요.', { cause });
    this.name = 'QuestionNotSentError';
    this.content = content;
  }
}

type SendOutcome =
  | { kind: 'sent'; result: SendMessageResult }
  /** 응답은 못 받았지만 서버에 저장돼 있었다 — 대화 캐시는 이미 서버 상태다 */
  | { kind: 'synced' };

/**
 * 질문을 보낸다. 응답을 못 받았으면(저장 여부를 모름) C-1 을 다시 받아,
 * 저장됐으면 `synced`, 저장 안 됐으면 `QuestionNotSentError` 로 끝난다.
 * C-1 마저 못 받으면 원래 에러 그대로다 — 저장 여부를 모르니 화면은 다시 보내지 말고 대화를 다시 받게 한다.
 */
async function sendQuestionWithRecovery(
  client: QueryClient,
  content: string,
): Promise<SendOutcome> {
  const question = content.trim();
  const lastIdBefore = lastMessageId(cachedMessages(client));
  // 보낼 때 이미 오프라인이면 요청이 기기를 떠나지 않았다 — 저장되지 않은 게 확실하고, 오프라인에서는 C-1 확인도 멈춰 기다린다.
  // 한계: 브라우저가 offline 을 잘못 알렸는데 요청이 서버에 닿아 저장된 뒤 응답만 끊기면 같은 질문이 두 번 쌓일 수 있다 — 세 가지가 겹쳐야 해 감수한다.
  // onlineManager 는 navigator.onLine 을 읽지 않고 offline 이벤트 뒤에만 false 다. 확인을 더 하면 진짜 오프라인에서 다시 멈춘다(#298)
  const wasOffline = !onlineManager.isOnline();
  try {
    return { kind: 'sent', result: await sendMessage(question) };
  } catch (error) {
    if (wasOffline && isUnknownOutcome(error))
      throw new QuestionNotSentError(question, error);
    if (
      !isUnknownOutcome(error) ||
      client.getQueryState(chatQueries.current().queryKey) === undefined
    )
      throw error;
    try {
      await client.refetchQueries(
        { queryKey: chatQueries.current().queryKey },
        { throwOnError: true },
      );
    } catch {
      throw error;
    }
    if (hasQuestionAfter(cachedMessages(client), lastIdBefore))
      return { kind: 'synced' };
    throw new QuestionNotSentError(question, error);
  }
}

/**
 * C-2 질문 보내기. 받은 질문과 답변(보통 GENERATING)을 대화 끝에 붙인다.
 * 하루 한도를 넘어도 에러가 아니라 답변이 FAILED + LIMIT_EXCEEDED 로 온다.
 */
export function useSendQuestion() {
  const queryClient = useQueryClient();
  const mutation = useSingleFlightMutation({
    mutationKey: chatMutationKeys.sendQuestion,
    mutationFn: (content: string, { client }) =>
      sendQuestionWithRecovery(client, content),
    onSuccess: async (outcome) => {
      if (outcome.kind === 'sent')
        await appendSent(queryClient, outcome.result);
    },
    // 서버가 막았으면(만드는 중 · 저장물 0개 · 동의 필요) 화면이 모르는 상태가 있다 — 다시 받아 맞춘다.
    // QuestionNotSentError 는 방금 확인해 대화가 이미 최신이다. 실패 안내는 화면이 mutation 의 error 로 그린다
    onError: (error) => {
      if (!(error instanceof QuestionNotSentError))
        void invalidateCurrentChat(queryClient);
    },
  });
  // 연타 거르기는 보낼 본문(앞뒤 공백을 지운 값)으로 비교한다 — '안녕' 과 '안녕 ' 은 같은 질문이다
  // C-20: 감싼 mutate 도 고정한다 — 효과 의존성에 넣어도 다시 그릴 때마다 또 보내지 않게
  const { mutate: singleFlightMutate, mutateAsyncOnce: singleFlightAsync } =
    mutation;
  const mutate = useCallback<typeof singleFlightMutate>(
    (content, options) => singleFlightMutate(content.trim(), options),
    [singleFlightMutate],
  );
  const mutateAsyncOnce = useCallback(
    (content: string) => singleFlightAsync(content.trim()),
    [singleFlightAsync],
  );
  return { ...mutation, mutate, mutateAsyncOnce };
}

/** C-4 다시 묻기. 실패한 답변 id 로 부르고, 그 답변이 같은 자리에서 GENERATING 으로 돌아간다 */
export function useRetryAnswer() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: chatMutationKeys.retryAnswer,
    mutationFn: retryMessage,
    onSuccess: (result) => replaceMessage(queryClient, result),
    // 404(지금 대화의 메시지가 아님) · 409(다시 물을 수 없음)는 화면이 옛 대화를 보고 있다는 뜻이다
    onError: () => invalidateCurrentChat(queryClient),
  });
}

/** C-5 새 대화 시작하기. 지금 대화를 비운다 — 비운 대화는 다시 볼 수 없다 */
export function useStartNewChat() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: chatMutationKeys.startNewChat,
    mutationFn: startNewChat,
    onSuccess: async () => {
      queryClient.removeQueries({
        queryKey: chatQueries.all,
        type: 'inactive',
      });
      await invalidateCurrentChat(queryClient);
    },
    // 409(답변을 만드는 중)면 화면이 모르는 답변이 있다 — 다시 받아 맞춘다
    onError: () => invalidateCurrentChat(queryClient),
  });
}

/**
 * S-4 원문 열기. 관련 저장물을 새 탭으로 연 뒤 보내 저장물을 확인으로 바꾼다 (CHAT-02 · INSIGHT-02).
 * 실패해도 원문은 이미 열려 있어 화면에 알리지 않는다 — 드물게 확인으로 바뀌지 않을 수 있다 (스펙 S-4 · PRD 4-3 제약)
 */
export function useOpenOriginal() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: chatMutationKeys.openOriginal,
    mutationFn: openItem,
    onSuccess: (_data, { savedItemId }) =>
      syncOpenedCollectionItem(queryClient, savedItemId),
  });
}
