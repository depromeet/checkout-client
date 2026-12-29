'use client';

/**
 * 챗봇 탭 채팅 방 — 대화를 불러와(C-1) 보내기 · 다시 묻기 · 새 대화를 잇는다 (서버 스펙 6절 "웹이 따르는 흐름").
 * 불러오는 중 · 실패는 부르는 쪽의 QueryBoundary 가 맡는다 (C-17).
 * 결과를 아는 실패는 대화 안에 그리고(실패 답변 · 보내지 못한 질문), 그 밖의 실패는 입력창 위 토스트로 알린다 (C-25).
 * 외부 AI 전송 동의를 철회했으면(내 정보 A-5) 이전 대화만 보이고 입력창은 꺼지며, 입력창 위 안내의 [다시 동의하기]는 이 화면에서 다시 동의 창을 띄운다.
 * 막은 버튼([다시 시도하기])은 숨기지 않고 누르면 안내 창을 띄운다 (PRD COMMON-03, 서버 채팅 스펙 6절 "동의를 철회한 동안").
 * 대화가 있는데 저장물이 0개면 입력창 위에 질문할 수 없는 이유와 [첫 링크 담기]를 둔다 (디자인 답변 12/10).
 * 토스트 · 입력 묶음은 대화 목록 아래에 떠 있어 대화가 그 뒤로 지나간다 (시안 3275:125395).
 */
import { useEffect, useState } from 'react';

import {
  useQuery,
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from '@tanstack/react-query';

import { Toast } from '@/components/toast/Toast';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import {
  chatQueries,
  QuestionNotSentError,
  useApplyPolledAnswer,
  useRetryAnswer,
  useSendQuestion,
  useStartNewChat,
} from '@/features/chat/chat-queries';
import { ChatComposer } from '@/features/chat/components/ChatComposer';
import { ChatMenu } from '@/features/chat/components/ChatMenu';
import {
  ChatMessageList,
  type PastUnsentQuestion,
} from '@/features/chat/components/ChatMessageList';
import { ChatNoSavedItemsNotice } from '@/features/chat/components/ChatNoSavedItemsNotice';
import { ChatWelcome } from '@/features/chat/components/ChatWelcome';
import {
  canSendQuestion,
  canStartNewChat,
  findGeneratingMessage,
  isUnknownOutcome,
  lastMessageId,
  pickPlaceholder,
  shouldShowProcessingNotice,
  toChatView,
} from '@/features/chat/utils';
import { AiReagreeDialog } from '@/features/consent/components/AiReagreeDialog';
import { ConsentRequiredDialog } from '@/features/consent/components/ConsentRequiredDialog';
import { ConsentWithdrawnNotice } from '@/features/consent/components/ConsentWithdrawnNotice';
import {
  memberQueries,
  useRefetchMeOnConsentBlock,
} from '@/features/member/member-queries';
import {
  isAiConsentWithdrawn,
  isConsentRequiredError,
} from '@/features/member/utils';
import { useFitsViewport } from '@/features/navigation/useFitsViewport';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

type ConsentDialog = 'required' | 'reagree' | null;

/** 첫 링크를 담은 뒤 토스트가 떠 있는 시간 — 가져오기 탭 일반 토스트와 같다 */
const FIRST_LINK_SAVED_TOAST_MS = 3_000;

export function ChatScreen() {
  const chat = useSuspenseInfiniteQuery({
    ...chatQueries.current(),
    select: toChatView,
  });
  const { latest, messages } = chat.data;
  // 만드는 중인 답변이 있으면 끝날 때까지 다시 부르고 받은 답을 대화에 넣는다 — 둘은 같은 id 로 짝지어 부른다 (C-3)
  const generating = findGeneratingMessage(messages);
  const pollingId = generating === null ? null : generating.id;
  useQuery(chatQueries.message(pollingId));
  useApplyPolledAnswer(pollingId);
  // 안에서 스크롤하는 화면 — 키보드가 열리면 앱 칸이 키보드 위 보이는 영역에 붙는다(#179)
  useFitsViewport();
  const sendQuestion = useSendQuestion();
  const retryAnswer = useRetryAnswer();
  const startNewChat = useStartNewChat();
  const { data: me } = useSuspenseQuery(memberQueries.me());
  const isConsentWithdrawn = isAiConsentWithdrawn(me);
  const [consentDialog, setConsentDialog] = useState<ConsentDialog>(null);
  // [첫 링크 담기] 시트에서 새로 담은 뒤 인사 화면 위 토스트 (시안 3425:8963)
  const [isFirstLinkSaved, setIsFirstLinkSaved] = useState(false);
  // 입력칸 문구 — 들어올 때마다 다른 것 하나. 다른 탭에 가도 화면은 숨겨질 뿐 상태가 남아(<Activity>) 숨겨질 때 다음 것을 골라 둔다
  const [placeholder, setPlaceholder] = useState(() =>
    pickPlaceholder(CHAT_COPY.placeholders, null),
  );

  // 토스트 내리기 타이머라 효과에서 한다(C-18). 떠 있는 시간은 가져오기 탭의 일반 토스트와 같다
  useEffect(() => {
    if (!isFirstLinkSaved) return;
    const id = setTimeout(
      () => setIsFirstLinkSaved(false),
      FIRST_LINK_SAVED_TOAST_MS,
    );
    return () => clearTimeout(id);
  }, [isFirstLinkSaved]);

  // [다시 시도하기]로 다시 보낸 질문 — 보내는 동안은 실패가 지워져 이것으로 같은 자리에 질문을 남기고,
  // 서버가 막아 결과를 아는 실패(403 · 409 등)로 끝나면 보내지 못한 질문으로 계속 보인다(failed). 다음 동작을 시작하면 비운다.
  // 처음 보낸 질문도 막혔을 때 입력창에 되돌릴 수 없으면(그사이 다음 질문을 씀) 같은 방식으로 남긴다
  const [resend, setResend] = useState<{
    question: string;
    failed: boolean;
  } | null>(null);
  // 다음 질문이 서버에 막혀 다시 대화의 마지막이 된 앞 보내지 못한 질문 — 다시 보내기(resend)와 따로 들어,
  // 막힌 다음 질문의 실패 토스트를 가리지 않는다. 다음 동작을 시작하면 비운다
  const [restoredUnsent, setRestoredUnsent] = useState<string | null>(null);
  const notSentQuestion =
    sendQuestion.error instanceof QuestionNotSentError
      ? sendQuestion.error.content
      : null;
  const unsentQuestion =
    notSentQuestion !== null
      ? { content: notSentQuestion, resending: false }
      : resend === null
        ? null
        : resend.failed
          ? { content: resend.question, resending: false }
          : sendQuestion.isPending
            ? { content: resend.question, resending: true }
            : null;
  const currentUnsent =
    unsentQuestion === null && restoredUnsent !== null
      ? { content: restoredUnsent, resending: false }
      : unsentQuestion;
  // 다음 질문을 보내 마지막이 아니게 된 보내지 못한 질문 — 안내는 남고 [다시 시도하기]만 사라진다 (CHAT-06).
  // 서버에 없는 질문이라 이 화면에만 있다 — 다시 들어오면(새로고침) 지금 보내지 못한 질문과 같이 사라진다
  const [pastUnsentQuestions, setPastUnsentQuestions] = useState<
    readonly PastUnsentQuestion[]
  >([]);
  // 다른 화면에 갔다 오기 전에 이미 알린 앞 메시지 받기 실패 — 그 실패의 몇 번째 오류인지(errorUpdateCount)로 기억한다.
  // 쿼리 오류 자체는 남겨야 목록이 다시 받을지 가른다(older.failed). 다시 받다 또 실패하면 횟수가 바뀌어 다시 알린다
  const [closedOlderErrorCount, setClosedOlderErrorCount] = useState<
    number | null
  >(null);
  const isOlderError =
    chat.isFetchNextPageError &&
    chat.errorUpdateCount !== closedOlderErrorCount;
  const isBusy =
    sendQuestion.isPending || retryAnswer.isPending || startNewChat.isPending;
  // 동의가 없어 막힌 실패(403)가 철회 때문이면(내 정보를 다시 받아 확인) 토스트 대신 철회 안내가 알린다. 필수 약관 동의가 남은 경우면 토스트를 그대로 띄운다
  const isBlockedByWithdrawal =
    isConsentWithdrawn &&
    (isConsentRequiredError(sendQuestion.error) ||
      isConsentRequiredError(retryAnswer.error));
  const hasActionError =
    !isBlockedByWithdrawal &&
    // 보내기 실패는 그 질문이 보내지 못한 질문으로 대화에 남으면(저장 안 됨 확인 · 다시 보내기 실패) 안내가 대신한다
    ((sendQuestion.isError && unsentQuestion === null) ||
      retryAnswer.isError ||
      startNewChat.isError ||
      isOlderError);

  // 새 동작을 시작하면 앞 동작의 실패 토스트는 내린다
  const clearActionErrors = () => {
    sendQuestion.reset();
    retryAnswer.reset();
    startNewChat.reset();
  };

  // 다른 탭에 갔다 돌아오면 떠 있던 토스트는 닫혀 있다(#170). 실패로 끝난 것만 지운다 — 보내는 중인 요청을 지우면
  // 돌아왔을 때 그 결과(보내지 못한 질문 · 실패 토스트)가 사라지고, 보내지 못한 질문은 대화에 남아야 해서 그 실패는 둔다
  useCloseOnHide(() => {
    setIsFirstLinkSaved(false);
    setPlaceholder((current) =>
      pickPlaceholder(CHAT_COPY.placeholders, current),
    );
    if (chat.isFetchNextPageError)
      setClosedOlderErrorCount(chat.errorUpdateCount);
    if (retryAnswer.isError) retryAnswer.reset();
    if (startNewChat.isError) startNewChat.reset();
    if (
      sendQuestion.isError &&
      !(sendQuestion.error instanceof QuestionNotSentError)
    )
      sendQuestion.reset();
  });

  // 다른 기기에서 철회해 이 화면이 아직 모르면 서버가 403 으로 막는다 — 내 정보를 다시 받아 철회 화면으로 바꾼다
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();

  // 철회 중이면 막은 버튼은 부르지 않고 안내 창을 띄운다
  const blockIfWithdrawn = () => {
    if (isConsentWithdrawn) setConsentDialog('required');
    return isConsentWithdrawn;
  };

  // 서버가 막아 결과를 아는 실패면 쓴 글을 입력창에 되돌린다. 그사이 다음 질문을 써 두었으면 그 글을 덮지 않고,
  // 막힌 질문을 보내지 못한 질문으로 대화에 남긴다. 결과를 모르는 실패는 다시 보내면 질문이 두 번 생길 수 있어 되돌리지 않고,
  // 저장 안 된 게 확인된 질문은 "보내지 못한 질문"으로 대화에 남는다
  // 지금 보내지 못한 질문은 대화의 마지막 메시지 뒤에 있다 — 그 자리에 안내로 남기고 새 질문을 보낸다
  const handleSend = (question: string, restoreQuestion: () => boolean) => {
    const previousUnsent =
      currentUnsent !== null && !currentUnsent.resending
        ? currentUnsent.content
        : null;
    if (previousUnsent !== null)
      setPastUnsentQuestions((past) => [
        ...past,
        { content: previousUnsent, afterId: lastMessageId(messages) },
      ]);
    clearActionErrors();
    setResend(null);
    setRestoredUnsent(null);
    // 끝난 뒤 처리는 프로미스로 한다 — 보내는 동안 다른 탭에 가 화면이 숨겨져도 돌아왔을 때 입력창에 글이 있다(useSingleFlightMutation)
    const sending = sendQuestion.mutateAsyncOnce(question);
    if (sending === undefined) return;
    sending.catch((error: Error) => {
      refetchMeOnConsentBlock(error);
      if (error instanceof QuestionNotSentError || isUnknownOutcome(error))
        return;
      if (!restoreQuestion()) {
        setResend({ question, failed: true });
        return;
      }
      // 서버가 막아 새 질문이 대화에 들어가지 않았다 — 앞 보내지 못한 질문이 다시 대화의 마지막이라 [다시 시도하기]를 되돌린다 (CHAT-06).
      // 보내는 동안 전송이 막혀 다른 보내기가 끼어들지 않으므로, 지난 목록 끝이 방금 옮긴 그 질문이다
      if (previousUnsent !== null) {
        setPastUnsentQuestions((past) => past.slice(0, -1));
        setRestoredUnsent(previousUnsent);
      }
    });
  };

  // 결과를 모르는 실패는 저장됐을 수 있어 남기지 않는다 — 대화를 다시 받아 저장됐으면 서버 대화로 보인다 (보내기와 같은 규칙)
  const handleResend = (question: string) => {
    if (blockIfWithdrawn()) return;
    clearActionErrors();
    setRestoredUnsent(null);
    setResend({ question, failed: false });
    const sending = sendQuestion.mutateAsyncOnce(question);
    if (sending === undefined) return;
    sending.then(
      () => setResend(null),
      (error: Error) => {
        refetchMeOnConsentBlock(error);
        setResend(
          error instanceof QuestionNotSentError || isUnknownOutcome(error)
            ? null
            : { question, failed: true },
        );
      },
    );
  };

  const handleRetry = (messageId: number) => {
    if (blockIfWithdrawn()) return;
    clearActionErrors();
    retryAnswer.mutate(messageId, { onError: refetchMeOnConsentBlock });
  };

  // 다시 동의 창이 닫히면(동의했든 취소했든) 철회로 막혔던 실패는 지운다 — 동의한 뒤 남은 403 이 토스트로 뜨지 않게
  const handleConsentDialogChange = (open: boolean) => {
    if (open) return;
    setConsentDialog(null);
    if (isBlockedByWithdrawal) clearActionErrors();
  };

  const handleStartNewChat = () => {
    clearActionErrors();
    setResend(null);
    setRestoredUnsent(null);
    // 지난 보내지 못한 질문은 대화를 비운 뒤에만 지운다 — 새 대화가 막히면 지금 대화에 그대로 남는다
    startNewChat.mutate(undefined, {
      onSuccess: () => setPastUnsentQuestions([]),
    });
  };

  // 입력창 위 안내 — 동의 철회가 먼저다(입력까지 막힘). 대화가 비었으면 저장물 0개 안내는 첫 진입 화면이 맡는다 (CHAT-05)
  const composerNotice = () => {
    if (isConsentWithdrawn)
      return (
        <ConsentWithdrawnNotice onReagree={() => setConsentDialog('reagree')}>
          {CHAT_COPY.consentWithdrawnNotice}
        </ConsentWithdrawnNotice>
      );
    if (!latest.hasSavedItems && messages.length > 0)
      return (
        <ChatNoSavedItemsNotice
          onFirstLinkSaved={() => setIsFirstLinkSaved(true)}
          onConsentRequired={() => setConsentDialog('required')}
        />
      );
    return null;
  };

  return (
    <div className="relative flex min-h-0 flex-[1_1_0px] flex-col bg-white">
      {/* 시안 72 띠(3015:29594): 흰 80% → 투명 그라데이션 위에 ⋯ 버튼이 떠 있다(위아래 12 · 좌우 20). 대화가 그 밑으로 지나가 띠는 누르기를 막지 않는다 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-end bg-linear-to-b from-white/80 to-transparent px-20 py-12">
        <ChatMenu
          dailyLimit={latest.dailyLimit}
          canStartNewChat={!isBusy && canStartNewChat(messages)}
          onStartNewChat={handleStartNewChat}
          className="pointer-events-auto relative"
        />
      </div>
      <ChatMessageList
        messages={messages}
        showProcessingNotice={shouldShowProcessingNotice(latest, messages)}
        unsentQuestion={currentUnsent}
        pastUnsentQuestions={pastUnsentQuestions}
        older={{
          // 앞 메시지를 못 받았으면 맨 위를 벗어났다 다시 닿을 때만 다시 받는다(목록이 가른다). 실패는 토스트로 알리고, 다시 받아 성공하면 토스트도 내려간다
          hasMore: chat.hasNextPage,
          isFetching: chat.isFetchingNextPage,
          failed: chat.isFetchNextPageError,
          onLoad: chat.fetchNextPage,
        }}
        onRetry={handleRetry}
        // 보내지 못한 질문의 [다시 시도하기]는 같은 질문을 다시 보낸다
        onResend={handleResend}
        emptyHasIllustration={!latest.hasSavedItems}
        empty={
          <ChatWelcome
            hasSavedItems={latest.hasSavedItems}
            onFirstLinkSaved={() => setIsFirstLinkSaved(true)}
            onConsentRequired={() => setConsentDialog('required')}
          />
        }
        footer={
          <>
            {hasActionError && (
              <Toast status="negative" className="mx-20">
                {CHAT_COPY.tryAgainLater}
              </Toast>
            )}
            {isFirstLinkSaved && !hasActionError && (
              <Toast status="positive" className="mx-20">
                {CHAT_COPY.firstLinkSaved}
              </Toast>
            )}
            {/* 동의를 철회했을 때만 입력까지 막고, 답변을 기다리거나 저장물이 0개면 보내기만 막는다 (CHAT-05 · CHAT-06) */}
            <ChatComposer
              disabled={isConsentWithdrawn}
              sendDisabled={isBusy || !canSendQuestion(latest, messages)}
              placeholder={
                isConsentWithdrawn
                  ? CHAT_COPY.consentWithdrawnPlaceholder
                  : placeholder
              }
              notice={composerNotice()}
              onSend={handleSend}
            />
          </>
        }
      />
      <ConsentRequiredDialog
        open={consentDialog === 'required'}
        onOpenChange={handleConsentDialogChange}
        onReagree={() => setConsentDialog('reagree')}
      />
      <AiReagreeDialog
        open={consentDialog === 'reagree'}
        onOpenChange={handleConsentDialogChange}
      />
    </div>
  );
}
