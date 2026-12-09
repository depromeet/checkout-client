import type { InfiniteData } from '@tanstack/react-query';

import type {
  ChatMessage,
  Reference,
} from '@/features/chat/api/chat-message.schema';
import type { CurrentChatPage } from '@/features/chat/api/get-current-chat.schema';
import type { MessageResult } from '@/features/chat/api/get-message.schema';
import type { SendMessageResult } from '@/features/chat/api/send-message.schema';
import { ApiError } from '@/lib/api/api-error';
import { formatKoreaDate } from '@/lib/korea-date';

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

/** 화면이 그리는 대화 — 첫 쪽(가장 최근)과 그릴 순서로 편 메시지 */
export interface ChatView {
  /** 한도 · 저장물 · 정리 중 값은 늘 첫 쪽이 최신이다 */
  latest: CurrentChatPage;
  messages: ChatMessage[];
}

/** 받은 대화(C-1 여러 쪽)를 화면 값으로 바꾼다 — 채팅 화면이 대화 조회의 `select` 로 쓴다 */
export function toChatView({
  pages,
}: {
  pages: readonly CurrentChatPage[];
}): ChatView {
  const [latest] = pages;
  // 이어 불러오는 조회는 첫 쪽을 받아야 성공한다 — 없으면 조회가 잘못된 것이라 경계가 실패로 그린다
  if (latest === undefined) throw new Error('대화의 첫 쪽이 없다');
  return { latest, messages: flattenMessages(pages) };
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

// ── 외부 AI 전송 동의 ────────────────────────────────

/**
 * 외부 AI 전송 동의를 철회한 상태인가 — 가입을 마친 회원(`termsAgreementRequired` 거짓)에서 `aiTransferAgreed` 가 거짓이면 철회다
 * (서버 채팅 스펙 0절 · 인증 A-5). 철회 동안 질문 · 다시 묻기를 막는다 (PRD COMMON-03)
 */
export function isAiConsentWithdrawn(me: {
  termsAgreementRequired: boolean;
  aiTransferAgreed: boolean;
}) {
  return !me.termsAgreementRequired && !me.aiTransferAgreed;
}

/** 질문 보내기(C-2) · 다시 묻기(C-4)가 동의가 없어 막힌 실패(403). 철회 전용 코드는 없어 필수 약관 동의가 남은 경우와 같다 */
export function isConsentRequiredError(error: unknown) {
  return (
    error instanceof ApiError && error.code === 'AUTH_TERMS_AGREEMENT_REQUIRED'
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

// ── 대화 스크롤 ───────────────────────────────────────

/** 맨 아래에서 이만큼 안이면 맨 아래에 있는 것으로 본다 — 끝 몇 px 차이로 따라 내려가지 않는 일을 막는다 (시안에 값이 없어 정한 값) */
export const NEAR_BOTTOM_PX = 24;

/** 스크롤 칸이 맨 아래 근처인가 */
export function isNearBottom({
  scrollTop,
  scrollHeight,
  clientHeight,
}: Pick<HTMLElement, 'scrollTop' | 'scrollHeight' | 'clientHeight'>) {
  return scrollHeight - scrollTop - clientHeight <= NEAR_BOTTOM_PX;
}

/**
 * 대화 끝이 바뀌었을 때 맨 아래로 따라 내려갈까 (시안 3275:125395 "위로 올려 읽는 중에 답변이 도착하면").
 * 맨 아래에 있었으면 따라가고, 새 질문을 보내 마지막 메시지가 바뀌었으면(보낸 사람은 자기 질문을 봐야 한다) 늘 따라간다.
 * 위로 올려 읽는 중에 같은 답변이 도착 · 실패로 바뀐 것뿐이면 따라가지 않는다 — 화면은 ↓ 버튼을 띄운다.
 */
export function shouldFollowTail({
  wasAtBottom,
  previousLastId,
  lastId,
}: {
  wasAtBottom: boolean;
  previousLastId: number | null;
  lastId: number | null;
}) {
  return wasAtBottom || previousLastId !== lastId;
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

/**
 * 저장일을 시안 모양(`2026.11.20`)으로 — 한국 시간 날짜(결정 기록 0017).
 * ⚠️ 임시: 채팅 화면 PR(#112)이 이 이름으로 저장일을 그린다 — 그 PR 이 병합되면 `formatKoreaDate` 를 바로 쓰고 지운다.
 */
export const formatSavedDate = formatKoreaDate;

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
