/**
 * 챗봇 답변 하나 — 상태마다 시안 화면이 다르다 (PRD 4-4 화면 상태 · CHAT-06).
 * 만드는 중 · 실패 · 완료 화면은 각 컴포넌트 파일에 있다.
 */
import type { ComponentType } from 'react';

import type {
  ChatMessage,
  MessageStatus,
} from '@/features/chat/api/chat-message.schema';
import { AnswerDone } from '@/features/chat/components/AnswerDone';
import { AnswerFailed } from '@/features/chat/components/AnswerFailed';
import { AnswerLoading } from '@/features/chat/components/AnswerLoading';

interface BotMessageProps {
  message: ChatMessage;
  /** [다시 시도하기]를 보일까 — `canRetryAnswer` */
  canRetry: boolean;
  /** 정리 중 안내를 붙일까 — `shouldShowProcessingNotice` 이고 이 답변이 마지막일 때 */
  showProcessingNotice: boolean;
  onRetry: (messageId: number) => void;
}

// 상태가 늘면 타입 오류로 빠진 화면을 찾게 한다. 각 화면은 자기가 쓰는 props 만 받는다
const ANSWER_BY_STATUS: Record<
  MessageStatus,
  ComponentType<BotMessageProps>
> = {
  GENERATING: AnswerLoading,
  FAILED: AnswerFailed,
  DONE: AnswerDone,
};

export function BotMessage(props: BotMessageProps) {
  const Answer = ANSWER_BY_STATUS[props.message.status];
  return <Answer {...props} />;
}
