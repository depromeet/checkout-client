'use client';

/**
 * 대화 — 오래된 것부터 위에서 아래로, 늘 최신(맨 아래)을 보여 준다 (CHAT-07, 서버 스펙 6절).
 * 맨 위에 닿으면 앞의 메시지를 더 받고, 받은 만큼 스크롤을 내려 보던 자리를 지킨다.
 * 위로 올려 읽는 중에는 입력창 위 가운데에 ↓ 버튼(`ChatFab` + `arrow-down`)을 띄운다 — 시안 "이전 대화 있음(위로 올림)"(3275:125395)대로 새 답변이 없어도 보인다(12/10 결정).
 * 답변이 도착해도 끌어내리지 않는다. 누르면 맨 아래로 가고, 맨 아래에 닿으면 버튼이 사라진다.
 * 시안 `Content`(2798:19739): 위 72(⋯ 버튼이 떠 있는 띠 자리) · 좌우 20 · 아래 16 · 말 사이 24.
 * 입력 묶음(`footer`)은 스크롤 칸 아래에 붙어 떠 있고, 대화가 그 뒤로 흐리게 비쳐 지나간다(시안 3275:125395).
 * 스크롤 칸 안에 두어 맨 아래로 내리면 마지막 말이 입력 묶음 위에서 끝난다.
 */
import {
  Fragment,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { ChatFab } from '@/components/chat-fab/ChatFab';
import { ArrowDownIcon } from '@/components/icons/ArrowDownIcon';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { BotMessage } from '@/features/chat/components/BotMessage';
import { UnsentQuestion } from '@/features/chat/components/UnsentQuestion';
import { UserMessage } from '@/features/chat/components/UserMessage';
import {
  canRetryAnswer,
  isNearBottom,
  shouldFollowTail,
} from '@/features/chat/utils';
import type { ChatMessage } from '@/lib/api/chat-message.schema';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const KEYBOARD_OPEN_ATTRIBUTE = 'data-keyboard-open';
/** 키보드로 자리를 맞춘 뒤 브라우저가 스스로 옮기는 것을 막는 시간(ms) — 실기기 iOS 는 맞춘 뒤 약 20ms 에 되돌렸다. 넉넉히 잡되 사용자 스크롤은 막지 않는다(손가락 · 휠이면 바로 푼다) */
const SETTLE_GUARD_MS = 400;

interface OlderMessages {
  hasMore: boolean;
  isFetching: boolean;
  /** 앞 메시지 받기가 실패했나 — 맨 위가 보이는 채로는 다시 부르지 않고, 맨 위를 벗어났다 다시 닿을 때만 다시 받는다 */
  failed: boolean;
  onLoad: () => void;
}

/** 다음 질문을 보내 마지막이 아니게 된 보내지 못한 질문 — 안내만 남는다. 그때 대화의 마지막 메시지(`afterId`) 바로 뒤에 그린다 */
export interface PastUnsentQuestion {
  content: string;
  /** 그때 대화의 마지막 메시지 id. 대화가 비어 있었으면 `null` — 대화 맨 앞에 그린다 */
  afterId: number | null;
}

interface ChatMessageListProps {
  messages: readonly ChatMessage[];
  /** 마지막 답변 아래에 정리 중 안내를 붙일까 — `shouldShowProcessingNotice` */
  showProcessingNotice: boolean;
  /**
   * 응답을 못 받았고 서버에도 없던 질문 — 실패 안내와 [다시 시도하기]로 다시 보낸다 (서버 스펙 C-2).
   * 다시 보내는 중(`resending`)에는 질문만 남긴다 — 처음 보낼 때처럼 안내 · 버튼 없이
   */
  unsentQuestion: { content: string; resending: boolean } | null;
  /** 지난 보내지 못한 질문 — 보낸 순서대로. 그 메시지가 대화에 없으면(다른 기기에서 새 대화) 그리지 않는다 */
  pastUnsentQuestions: readonly PastUnsentQuestion[];
  older: OlderMessages;
  onRetry: (messageId: number) => void;
  onResend: (question: string) => void;
  /** 대화가 비었을 때 그릴 것 */
  empty: ReactNode;
  /** 빈 대화에 저장물 0개 안내와 그림이 있는가 */
  emptyHasIllustration: boolean;
  /** 스크롤 칸 아래에 떠 있는 입력 묶음 — 대화가 그 뒤로 지나간다 */
  footer: ReactNode;
}

export function ChatMessageList({
  messages,
  showProcessingNotice,
  unsentQuestion,
  pastUnsentQuestions,
  older,
  onRetry,
  onResend,
  empty,
  emptyHasIllustration,
  footer,
}: ChatMessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  /** 앞 메시지를 받기 직전의 전체 높이 — 받은 뒤 늘어난 만큼 스크롤을 내린다 */
  const heightBeforeOlderRef = useRef<number | null>(null);
  /** 끝이 바뀌기 직전에 맨 아래였나 · 그때 마지막 메시지 — 따라 내려갈지 정할 때 읽는다(그리기에 쓰지 않아 ref) */
  const wasAtBottomRef = useRef(true);
  const previousLastIdRef = useRef<number | null>(null);
  /** 마지막으로 스크롤했을 때의 위치 · 칸 높이 — 칸 높이가 바뀌면(키보드) 이전 대화의 바닥 끝선을 지키는 데 쓴다(그리기에 쓰지 않아 ref) */
  const scrollTopRef = useRef(0);
  const heightAtScrollRef = useRef(0);
  /** 키보드로 자리를 맞춘 직후 지킬 자리 · 시각 — iOS 가 키보드를 내린 뒤 스크롤을 스스로 옛 자리로 되돌린다(실기기 기록: 맞춘 0 → 17ms 뒤 205) */
  const settledRef = useRef<{ top: number; until: number } | null>(null);

  const last = messages.at(-1);
  const [first] = messages;
  const firstId = first === undefined ? null : first.id;
  const lastId = last === undefined ? null : last.id;
  // 새 말이 붙거나 마지막 답변의 상태가 바뀌면 끝이 바뀐 것이다
  const tailKey = `${lastId ?? ''}:${last === undefined ? '' : last.status}:${unsentQuestion === null ? '' : unsentQuestion.content}`;
  const { hasMore, isFetching, failed, onLoad } = older;
  const [isAtBottom, setIsAtBottom] = useState(true);

  // ↓ 버튼만 맨 아래까지 부드럽게 내려간다(QA) — 새 답변 따라가기 · 앞 메시지 받은 뒤 자리 지키기는 바로 옮긴다.
  // 동작 줄이기면 바로 옮긴다
  const scrollToBottom = () => {
    const scroll = scrollRef.current;
    if (scroll === null) return;
    scroll.scrollTo({
      top: scroll.scrollHeight,
      behavior: window.matchMedia(REDUCED_MOTION).matches ? 'auto' : 'smooth',
    });
  };

  // 지난 보내지 못한 질문은 붙을 메시지가 있어야 그려진다 — 다른 기기에서 새 대화를 시작해 대화가 비면 맨 앞(afterId null)에 붙은 것만 남는다
  const isEmpty =
    messages.length === 0 &&
    unsentQuestion === null &&
    !pastUnsentQuestions.some((past) => past.afterId === null);
  // 보내지 못한 질문이 마지막 메시지 뒤에 있으면 그 답변은 마지막이 아니다 — 답변의 [다시 시도하기]를 숨긴다 (CHAT-06)
  const hasUnsentAtEnd =
    unsentQuestion !== null ||
    pastUnsentQuestions.some((past) => past.afterId === lastId);
  const renderPastUnsent = (afterId: number | null) =>
    pastUnsentQuestions.map(
      (past, index) =>
        past.afterId === afterId && (
          // 지난 목록은 뒤에 붙기만 해 순번이 바뀌지 않는다
          <li key={`unsent-${index}`}>
            <UnsentQuestion content={past.content} showNotice onResend={null} />
          </li>
        ),
    );

  // 다른 화면에 갔다 돌아오면 보던 자리로 맞춘다 (CHAT-02) — 숨겨진 동안(<Activity>) 브라우저가 스크롤을 0 으로 잃을 때가 있다(Chromium · WebKit).
  // ref 는 숨겨져도 남는다. 처음 그릴 때는 0 이라 아무 일도 없다. 맨 위가 보여 앞 메시지를 받기 전에, 그리기 전에 맞춘다
  useLayoutEffect(() => {
    const scroll = scrollRef.current;
    if (scroll !== null) scroll.scrollTop = scrollTopRef.current;
  }, []);

  // 끝이 바뀌면 맨 아래였거나 새 질문을 보냈을 때만 따라 내려간다. 스크롤은 화면(DOM) 일이라 효과에서 한다 (C-18)
  // 빈 대화(첫 진입 화면)는 위에서부터 보여야 해 따라가지 않는다
  useEffect(() => {
    const follow = shouldFollowTail({
      wasAtBottom: wasAtBottomRef.current,
      previousLastId: previousLastIdRef.current,
      lastId,
    });
    previousLastIdRef.current = lastId;
    const scroll = scrollRef.current;
    if (follow && !isEmpty && scroll) {
      // 앱이 따라 내려가는 스크롤은 키보드 뒤 자리 지킴이 되돌리지 않게 푼다
      settledRef.current = null;
      scroll.scrollTop = scroll.scrollHeight;
    }
  }, [tailKey, lastId, isEmpty]);

  // 손가락 · 휠로 직접 스크롤하기 시작하면 키보드 뒤 자리 지킴을 푼다
  const handleUserScroll = () => {
    settledRef.current = null;
  };

  // 스크롤할 때마다 맨 아래인지 적는다 — 맨 아래가 아니면 ↓ 버튼이 보인다. 따라 내려간 스크롤도 여기로 와서 버튼이 사라진다
  const handleScroll = () => {
    const scroll = scrollRef.current;
    if (scroll === null) return;
    // 맞춘 직후 브라우저가 스스로 옮기면 맞춘 자리로 되돌린다 — 손가락 · 휠 스크롤은 시작할 때 지킴을 푼다(handleUserScroll)
    const settled = settledRef.current;
    if (settled !== null && performance.now() < settled.until) {
      if (Math.abs(scroll.scrollTop - settled.top) > 1) {
        scroll.scrollTop = settled.top;
        return;
      }
    } else settledRef.current = null;
    const atBottom = isNearBottom(scroll);
    setIsAtBottom(atBottom);
    // 칸 높이가 바뀌었는데 아직 맞추기 전(아래 효과)에 온 스크롤은 기준으로 삼지 않는다 — 브라우저가 칸 높이에 맞춰 스크롤을 깎으면
    // 바뀌기 전 기준을 덮어써, 키보드를 내렸을 때 읽던 자리로 돌아오지 못한다(WebKit). 처음(0)은 그대로 받는다
    const resizePending =
      heightAtScrollRef.current !== 0 &&
      scroll.clientHeight !== heightAtScrollRef.current;
    if (resizePending) return;
    wasAtBottomRef.current = atBottom;
    scrollTopRef.current = scroll.scrollTop;
    heightAtScrollRef.current = scroll.clientHeight;
  };

  // 키보드나 여러 줄 입력으로 공간이 줄어도 맨 아래를 보던 대화와 저장물 0개 안내는 입력창 위에 맞춘다.
  // 이전 대화는 바닥 끝선을 지킨다(#285, QA) — 칸이 줄어든 만큼 내려 입력창 바로 위에 보이던 내용을 그대로 두고, 키보드를 내리면 늘어난 만큼 올려 제자리로 돌린다.
  // iOS 는 키보드가 올라오는 동안 페이지를 끌어올려 바닥 끝선이 유지된 채 보이는데, 위쪽을 고정하면 앱 칸을 붙이는 순간 키보드 높이만큼 툭 내려앉았다.
  useEffect(() => {
    const scroll = scrollRef.current;
    const composer = footerRef.current;
    if (
      scroll === null ||
      composer === null ||
      typeof ResizeObserver === 'undefined'
    )
      return;

    const root = document.documentElement;
    const keepTailAboveComposer = () => {
      const keyboardOpen = root.hasAttribute(KEYBOARD_OPEN_ATTRIBUTE);
      if (isEmpty || wasAtBottomRef.current) {
        // 맨 아래를 보던 대화는 키보드를 내릴 때도 다시 붙인다 — 내리면 칸이 늘었다가 하단 탭이 돌아와 다시 줄어, 탭 높이만큼 덜 내려온 채 남았다(iOS · WebKit)
        if (!isEmpty || (keyboardOpen && emptyHasIllustration))
          scroll.scrollTop = scroll.scrollHeight;
      } else {
        // 칸 높이가 바뀌기 전 마지막 스크롤 기준으로 — 줄면 내려가고 늘면 올라간다
        const shrunk = heightAtScrollRef.current - scroll.clientHeight;
        if (shrunk !== 0) scroll.scrollTop = scrollTopRef.current + shrunk;
      }
      // 맞춘 뒤의 자리를 새 기준으로 — 위 스크롤 처리(handleScroll)가 다시 받기 시작한다
      // 처음 잰 때(0)는 맞춘 것이 아니라 지키지 않는다
      const resized =
        heightAtScrollRef.current !== 0 &&
        heightAtScrollRef.current !== scroll.clientHeight;
      scrollTopRef.current = scroll.scrollTop;
      heightAtScrollRef.current = scroll.clientHeight;
      // 지킴은 이전 대화를 읽던 경우와 맨 아래에서 키보드를 내린 경우만 — 내린 직후 WebKit 이 스스로 하단 탭 높이만큼 올렸다.
      // 키보드를 연 맨 아래 · 빈 대화에 걸면 0.4초 안에 붙은 새 답변을 따라 내려간 스크롤까지 옛 자리로 되돌린다
      if (resized && !isEmpty && (!wasAtBottomRef.current || !keyboardOpen))
        settledRef.current = {
          top: scroll.scrollTop,
          until: performance.now() + SETTLE_GUARD_MS,
        };
    };

    const resizeObserver = new ResizeObserver(keepTailAboveComposer);
    resizeObserver.observe(scroll);
    resizeObserver.observe(composer);
    // 목록 높이가 먼저 줄면 열림 표시만 늦게 붙고 크기 변화는 다시 없을 수 있다.
    const keyboardObserver = new MutationObserver(keepTailAboveComposer);
    keyboardObserver.observe(root, {
      attributeFilter: [KEYBOARD_OPEN_ATTRIBUTE],
    });
    return () => {
      resizeObserver.disconnect();
      keyboardObserver.disconnect();
    };
  }, [isEmpty, emptyHasIllustration]);

  // 앞 메시지가 위에 붙은 뒤, 그리기 전에 보던 자리로 맞춘다
  useLayoutEffect(() => {
    const scroll = scrollRef.current;
    const before = heightBeforeOlderRef.current;
    if (!scroll || before === null) return;
    scroll.scrollTop += scroll.scrollHeight - before;
    heightBeforeOlderRef.current = null;
  }, [firstId]);

  // 앞 메시지 받기가 끝났는데 첫 메시지가 그대로면(실패 · 취소) 재 둔 높이를 버린다 — 남기면 나중에 첫 메시지가
  // 바뀔 때(새 대화) 그 높이로 스크롤을 옮겨 버린다. 받아 와 첫 메시지가 바뀐 경우는 위 효과가 먼저 돌아 이미 비어 있다
  useEffect(() => {
    if (!isFetching) heightBeforeOlderRef.current = null;
  }, [isFetching]);

  // 맨 위가 보이면 앞 메시지를 더 받는다 — 브라우저 관찰자라 효과에서 한다 (C-18)
  // 실패한 뒤에는 관찰을 다시 걸 때 바로 오는 "보임"을 넘긴다 — 맨 위가 보이는 채로 다시 부르면 실패와 재요청이 끝없이 이어진다.
  // 맨 위를 벗어났다가 다시 닿으면(사용자가 다시 올림) 그때 한 번 더 받는다
  useEffect(() => {
    const scroll = scrollRef.current;
    const top = topRef.current;
    if (!scroll || !top || !hasMore || isFetching) return;
    let armed = !failed;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry === undefined) return;
        if (!entry.isIntersecting) {
          armed = true;
          return;
        }
        if (!armed) return;
        heightBeforeOlderRef.current = scroll.scrollHeight;
        onLoad();
      },
      { root: scroll },
    );
    observer.observe(top);
    return () => observer.disconnect();
  }, [hasMore, isFetching, failed, onLoad]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        onTouchStart={handleUserScroll}
        onWheel={handleUserScroll}
        // 목록 끝에서 더 끌어도 튕기거나 바깥이 같이 끌리지 않게 — 전역은 페이지 · 창에만 건다(globals.css, #185)
        // 안쪽을 칸 높이 이상으로 세워, 대화가 짧아도 입력 묶음이 맨 아래에 붙는다
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-none"
      >
        <div ref={topRef} aria-hidden />
        {isEmpty ? (
          <div className="flex-1">{empty}</div>
        ) : (
          <ol className="flex flex-1 flex-col gap-24 px-20 pt-72 pb-16">
            {renderPastUnsent(null)}
            {messages.map((message) => (
              <Fragment key={message.id}>
                <li>
                  {message.role === 'USER' ? (
                    <UserMessage content={message.content} />
                  ) : (
                    <BotMessage
                      message={message}
                      canRetry={
                        !hasUnsentAtEnd && canRetryAnswer(message, messages)
                      }
                      showProcessingNotice={
                        showProcessingNotice && message.id === lastId
                      }
                      onRetry={onRetry}
                    />
                  )}
                </li>
                {renderPastUnsent(message.id)}
              </Fragment>
            ))}
            {unsentQuestion !== null && (
              <li>
                <UnsentQuestion
                  content={unsentQuestion.content}
                  showNotice={!unsentQuestion.resending}
                  onResend={() => onResend(unsentQuestion.content)}
                />
              </li>
            )}
          </ol>
        )}
        <div ref={footerRef} className="sticky bottom-0 z-10">
          {/* 시안은 입력창 위 12 가운데 — 입력 묶음 위 끝에서 4 아래(입력창 칸의 위 안쪽 16 - 12)에 띄운다 */}
          {!isAtBottom && !isEmpty && (
            <ChatFab
              icon={ArrowDownIcon}
              aria-label={CHAT_COPY.scrollToLatest}
              onClick={scrollToBottom}
              className="absolute bottom-full left-1/2 -translate-x-1/2 translate-y-4"
            />
          )}
          {footer}
        </div>
      </div>
    </div>
  );
}
