import type { InfiniteData } from '@tanstack/react-query';

import type {
  ChatMessage,
  Reference,
} from '@/features/chat/api/chat-message.schema';
import type { CurrentChatPage } from '@/features/chat/api/get-current-chat.schema';
import type { MessageResult } from '@/features/chat/api/get-message.schema';
import type { SendMessageResult } from '@/features/chat/api/send-message.schema';
import { ApiError } from '@/lib/api/api-error';

// ── 질문 ─────────────────────────────────────────────

/** 질문 최대 글자 수 — 앞뒤 공백을 뺀 길이를 JS `length` 로 센다 (PRD 4-4 제약, 서버 C-2) */
export const MAX_QUESTION_LENGTH = 500;

/** 보낼 수 있는 질문인가 — 앞뒤 공백을 빼고 1 ~ 500자 */
export function isSendableQuestion(text: string) {
  const { length } = text.trim();
  return length > 0 && length <= MAX_QUESTION_LENGTH;
}

// ── 대화 ─────────────────────────────────────────────

/**
 * C-1 을 여러 쪽 받았을 때 화면에 그릴 순서(오래된 것부터)로 편다.
 * 첫 쪽이 가장 최근이고, 다음 쪽일수록 앞의 메시지다. 쪽 안은 오래된 것부터 온다.
 */
export function flattenMessages(pages: readonly CurrentChatPage[]) {
  return pages.toReversed().flatMap((page) => page.messages);
}

/** 마지막 메시지의 id — 대화가 비었으면 null */
export function lastMessageId(messages: readonly ChatMessage[]) {
  const last = messages.at(-1);
  return last === undefined ? null : last.id;
}

/** 기다리는 답변 — 서버는 만드는 중인 답변을 하나만 둔다(C-2 `CHAT_ANSWER_IN_PROGRESS`) */
export function findGeneratingMessage(messages: readonly ChatMessage[]) {
  return messages.find((message) => message.status === 'GENERATING') ?? null;
}

/** 이 메시지 뒤에 새 질문이 있나 — 응답을 못 받은 질문이 서버에 저장됐는지 볼 때. `null` 이면 대화가 비어 있었다 */
export function hasQuestionAfter(
  messages: readonly ChatMessage[],
  messageId: number | null,
) {
  return messages.some(
    (message) =>
      message.role === 'USER' && (messageId === null || message.id > messageId),
  );
}

/** 질문 보내기 · [새 대화 시작하기]는 저장물이 있고 기다리는 답변이 없을 때만 (CHAT-05 · CHAT-07) */
export function canSendQuestion(
  page: Pick<CurrentChatPage, 'hasSavedItems'>,
  messages: readonly ChatMessage[],
) {
  return page.hasSavedItems && findGeneratingMessage(messages) === null;
}

export function canStartNewChat(messages: readonly ChatMessage[]) {
  return findGeneratingMessage(messages) === null;
}

/**
 * [다시 시도하기]를 보일까 — 서버의 `retryable` 을 믿되, 마지막 메시지일 때만.
 * 새 질문을 보내면 앞 실패 답변의 `retryable` 은 서버에서 거짓이 되지만, 그 답변을 다시 받기 전까지 캐시에는 참으로 남는다 (CHAT-06)
 */
export function canRetryAnswer(
  message: ChatMessage,
  messages: readonly ChatMessage[],
) {
  return message.retryable && lastMessageId(messages) === message.id;
}

/**
 * 정리 중 안내("방금 담은 정보는 정리가 끝나면 꺼내볼 수 있어요")를 마지막 답변 아래에 붙일까.
 * 지금 정리 중인 저장물이 있고, 마지막 메시지가 완료된 답변일 때만 — 만드는 중 · 실패에는 붙이지 않는다 (서버 답변 12/2 1번)
 */
export function shouldShowProcessingNotice(
  page: Pick<CurrentChatPage, 'hasProcessingItems'>,
  messages: readonly ChatMessage[],
) {
  const last = messages.at(-1);
  return (
    page.hasProcessingItems &&
    last !== undefined &&
    last.role === 'ASSISTANT' &&
    last.status === 'DONE'
  );
}

// ── 보내기 · 다시 부르기 ─────────────────────────────

/** 서버가 질문을 저장했는지 응답만으로는 모르는 실패 — 연결 끊김 · 시간 초과 · 서버 오류. 이때만 C-1 로 저장 여부를 확인한다 */
export function isUnknownOutcome(error: unknown) {
  if (!(error instanceof ApiError)) return false;
  if (error.kind === 'network' || error.kind === 'timeout') return true;
  return error.kind === 'http' && error.status !== null && error.status >= 500;
}

/** 답변 하나(C-3)를 몇 번 불렀나 — 성공 + 실패 */
export function pollAttempts(
  state: { dataUpdateCount: number; errorUpdateCount: number } | undefined,
) {
  if (state === undefined) return 0;
  return state.dataUpdateCount + state.errorUpdateCount;
}

/** 상한까지 남았으면 다시 부른다 — 응답이 실패여도 센다 */
export function hasPollAttemptsLeft(
  attemptsSoFar: number,
  maxAttempts: number,
) {
  return attemptsSoFar < maxAttempts;
}

/** 답변(C-3)을 한 번 부른 결과 */
export type AnswerPollOutcome =
  { kind: 'answer'; result: MessageResult } | { kind: 'error'; error: unknown };

/** 답변을 한 번 받은 뒤 대화 캐시에 할 일 */
export type AnswerPollAction =
  | { kind: 'replace'; result: MessageResult }
  | { kind: 'refetchChat' }
  | { kind: 'none' };

const NO_POLL_ACTION: AnswerPollAction = { kind: 'none' };

/**
 * 답변을 한 번 받은 뒤 할 일. `attempts` 는 이번 것까지 센 횟수다.
 * 끝난 답변이면 대화의 그 자리에 넣는다. 404(다른 곳에서 대화를 비움)이거나 상한의 마지막 시도였는데 못 끝났으면
 * 대화를 다시 받아 서버 판정(30초 FAILED)을 가져온다
 */
export function answerPollAction(
  outcome: AnswerPollOutcome,
  attempts: number,
  maxAttempts: number,
): AnswerPollAction {
  const isLastAttempt = !hasPollAttemptsLeft(attempts, maxAttempts);
  if (outcome.kind === 'error') {
    const isGone =
      outcome.error instanceof ApiError && outcome.error.status === 404;
    return isLastAttempt || isGone ? { kind: 'refetchChat' } : NO_POLL_ACTION;
  }
  if (outcome.result.message.status !== 'GENERATING')
    return { kind: 'replace', result: outcome.result };
  return isLastAttempt ? { kind: 'refetchChat' } : NO_POLL_ACTION;
}

/** 답변 쿼리의 상태 — TanStack `QueryState` 에서 쓰는 것만 */
interface AnswerPollState {
  status: 'pending' | 'success' | 'error';
  data: MessageResult | undefined;
  error: unknown;
  dataUpdateCount: number;
  errorUpdateCount: number;
}

/**
 * 방금 받은 결과로 할 일 — 쿼리 상태를 읽어 `answerPollAction` 에 넘긴다.
 * 실패해도 앞서 받은 `data` 는 남아 있으므로 마지막 결과는 `status` 로 가른다. 아직 받은 것이 없으면 할 일이 없다
 */
export function settledAnswerPollAction(
  state: AnswerPollState,
  maxAttempts: number,
): AnswerPollAction {
  const attempts = pollAttempts(state);
  if (state.status === 'error')
    return answerPollAction(
      { kind: 'error', error: state.error },
      attempts,
      maxAttempts,
    );
  if (state.data === undefined) return NO_POLL_ACTION;
  return answerPollAction(
    { kind: 'answer', result: state.data },
    attempts,
    maxAttempts,
  );
}

/**
 * 답변을 다시 부를까 — 끝난 답변을 받았거나 상한에 닿으면 멈춘다.
 * 실패는 횟수에만 센다 — 응답값만 보고 멈추면 첫 응답이 실패했을 때 다시 부르지 않는다
 */
export function shouldPollAnswer(
  state: Pick<AnswerPollState, 'data' | 'dataUpdateCount' | 'errorUpdateCount'>,
  maxAttempts: number,
) {
  const isFinished =
    state.data !== undefined && state.data.message.status !== 'GENERATING';
  return !isFinished && hasPollAttemptsLeft(pollAttempts(state), maxAttempts);
}

// ── 대화 캐시 고치기 ─────────────────────────────────
// 보내기 · 다시 묻기 · 답변 도착은 C-1 을 다시 받지 않고 받은 메시지를 대화에 바로 넣는다.
// 첫 쪽(pages[0])이 가장 최근이라 새 메시지와 하루 한도 · 정리 중 값은 거기에 둔다. 대화를 아직 못 받았으면 그대로 둔다.

type ChatPages<P> = InfiniteData<CurrentChatPage, P>;

/** 보낸 질문과 받은 답변을 첫 쪽 끝에 붙이고, 한도 · 정리 중 값을 그 쪽에 맞춘다 (C-2) */
export function appendSentMessages<P>(
  data: ChatPages<P> | undefined,
  {
    chatId,
    question,
    answer,
    dailyLimit,
    hasProcessingItems,
  }: SendMessageResult,
): ChatPages<P> | undefined {
  if (data === undefined) return data;
  const [latest, ...older] = data.pages;
  if (latest === undefined) return data;
  return {
    ...data,
    pages: [
      {
        ...latest,
        chatId,
        dailyLimit,
        hasProcessingItems,
        messages: [...latest.messages, question, answer],
      },
      ...older,
    ],
  };
}

/** 같은 id 의 메시지를 바꿔 끼운다 — 다시 묻기 · 답변 도착은 새 말풍선이 아니라 같은 자리다 (C-3 · C-4) */
export function replaceMessageIn<P>(
  data: ChatPages<P> | undefined,
  { message, dailyLimit, hasProcessingItems }: MessageResult,
): ChatPages<P> | undefined {
  if (data === undefined) return data;
  return {
    ...data,
    pages: data.pages.map((page, index) => ({
      ...page,
      ...(index === 0 && { dailyLimit, hasProcessingItems }),
      messages: page.messages.map((item) =>
        item.id === message.id ? message : item,
      ),
    })),
  };
}

// ── 관련 저장물 ─────────────────────────────────────

const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * 서버가 준 원문 주소를 링크로 써도 되나 (C-53). `http:` · `https:` 만 통과하고, 나머지(`javascript:` · `data:` · 깨진 주소)는 null.
 * 링크로 그릴 때는 이 함수가 돌려준 값만 쓴다.
 */
export function toSafeExternalUrl(url: string) {
  try {
    const parsed = new URL(url);
    return SAFE_URL_PROTOCOLS.has(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}

/**
 * 관련 저장물을 답변에 쓴 것과 "관련자료"로 나눈다. 서버가 보일 순서대로 주므로 순서는 그대로 둔다 (CHAT-02).
 * 삭제된 저장물도 `cited` 는 그대로 와서 원래 자리에 남는다.
 */
export function splitReferences(references: readonly Reference[]) {
  return {
    cited: references.filter((reference) => reference.cited),
    related: references.filter((reference) => !reference.cited),
  };
}

/** 저장일을 시안 모양(`2026.11.20`)으로 — 보는 사람의 지역 시간 날짜 */
export function formatSavedDate(isoDateTime: string) {
  const date = new Date(isoDateTime);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}.${month}.${day}`;
}

// ── 답변 글 ─────────────────────────────────────────

/** 답변 글 한 조각. 굵게만 있다 */
export interface AnswerTextRun {
  text: string;
  bold: boolean;
}

/** 한 줄 = 조각들 */
export type AnswerLine = AnswerTextRun[];

export type AnswerBlock =
  | { kind: 'paragraph'; lines: AnswerLine[] }
  | { kind: 'list'; items: AnswerLine[] };

const LIST_ITEM_PREFIX = '- ';
const BOLD_MARK = '**';

/** `**굵게**` 를 조각으로 나눈다. 짝이 없는 `**` 는 글자 그대로 둔다 */
function parseInline(line: string): AnswerLine {
  const runs: AnswerLine = [];
  let rest = line;
  for (;;) {
    const open = rest.indexOf(BOLD_MARK);
    const close =
      open === -1 ? -1 : rest.indexOf(BOLD_MARK, open + BOLD_MARK.length);
    if (close === -1) break;
    const before = rest.slice(0, open);
    const bold = rest.slice(open + BOLD_MARK.length, close);
    if (before !== '') runs.push({ text: before, bold: false });
    if (bold !== '') runs.push({ text: bold, bold: true });
    rest = rest.slice(close + BOLD_MARK.length);
  }
  if (rest !== '') runs.push({ text: rest, bold: false });
  return runs;
}

/**
 * 답변 글을 그릴 단위로 나눈다. 서버 답변 글은 굵게(`**글**`) · 목록(`- `) · 줄바꿈만 쓴다 (PRD 4-4 제약).
 * 그 밖의 표시(링크 · 이미지 · 표 · HTML)는 해석하지 않고 글자 그대로 둔다 — HTML 로 실행하지 않는다 (C-53).
 * 빈 줄은 문단을 나누고, 이어진 `- ` 줄은 목록 하나가 된다.
 */
export function parseAnswerContent(content: string): AnswerBlock[] {
  const blocks: AnswerBlock[] = [];
  for (const rawLine of content.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trimEnd();
    const last = blocks.at(-1);
    if (line.trim() === '') {
      blocks.push({ kind: 'paragraph', lines: [] });
      continue;
    }
    if (line.startsWith(LIST_ITEM_PREFIX)) {
      const item = parseInline(line.slice(LIST_ITEM_PREFIX.length));
      if (last !== undefined && last.kind === 'list') last.items.push(item);
      else blocks.push({ kind: 'list', items: [item] });
      continue;
    }
    if (last !== undefined && last.kind === 'paragraph')
      last.lines.push(parseInline(line));
    else blocks.push({ kind: 'paragraph', lines: [parseInline(line)] });
  }
  return blocks.filter(
    (block) => block.kind === 'list' || block.lines.length > 0,
  );
}
