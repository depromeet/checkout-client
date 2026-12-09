/**
 * 답변 실패 — 하루 사용량 초과 · 그 밖의 오류마다 안내, 그 밖의 오류만 [다시 시도하기] (시안 2798:19999 · 2798:20056)
 * 안내 `Body 1/Normal - Medium` gray-900, 버튼 Small · Outlined, 사이 8.
 */
import { Button } from '@/components/button/Button';
import type {
  ChatMessage,
  FailCode,
} from '@/features/chat/api/chat-message.schema';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { BotBubble } from '@/features/chat/components/BotBubble';

const FAILED_COPY: Record<FailCode, string> = {
  LIMIT_EXCEEDED: CHAT_COPY.limitExceeded,
  ERROR: CHAT_COPY.answerFailed,
};

interface AnswerFailedProps {
  message: ChatMessage;
  /** [다시 시도하기]를 보일까 — `canRetryAnswer` */
  canRetry: boolean;
  onRetry: (messageId: number) => void;
}

export function AnswerFailed({
  message,
  canRetry,
  onRetry,
}: AnswerFailedProps) {
  // 실패 코드가 비어 오면 그 밖의 오류로 본다
  const copy =
    FAILED_COPY[message.failCode === null ? 'ERROR' : message.failCode];

  return (
    <BotBubble>
      <div className="flex flex-col items-start gap-8">
        <p className="typo-body-1-normal-medium text-gray-900">{copy}</p>
        {canRetry && (
          <Button
            variant="outlined"
            size="small"
            onClick={() => onRetry(message.id)}
          >
            {CHAT_COPY.retry}
          </Button>
        )}
      </div>
    </BotBubble>
  );
}
