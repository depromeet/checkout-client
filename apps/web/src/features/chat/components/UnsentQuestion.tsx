/**
 * 보내지 못한 질문 — 응답을 못 받았고 서버에도 없던 질문(서버 스펙 C-2). 질문 말풍선 아래에 실패 안내를 붙인다.
 * 안내 · 버튼 모양은 답변 실패(`AnswerFailed`, 시안 2798:20056)와 같다.
 * [다시 시도하기]는 대화의 마지막일 때만 둔다 — 그 뒤에 다른 질문을 보내면 안내는 남고 버튼만 사라진다 (CHAT-06)
 */
import { Button } from '@/components/button/Button';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { BotBubble } from '@/features/chat/components/BotBubble';
import { UserMessage } from '@/features/chat/components/UserMessage';

interface UnsentQuestionProps {
  content: string;
  /** 실패 안내를 붙일까 — 다시 보내는 동안은 처음 보낼 때처럼 질문만 남긴다 */
  showNotice: boolean;
  /** [다시 시도하기]를 누르면 — 대화의 마지막이 아니면 `null` 이라 버튼이 없다 */
  onResend: (() => void) | null;
}

export function UnsentQuestion({
  content,
  showNotice,
  onResend,
}: UnsentQuestionProps) {
  return (
    <div className="flex flex-col gap-24">
      <UserMessage content={content} />
      {showNotice && (
        <BotBubble>
          <div className="flex flex-col items-start gap-8">
            <p className="typo-body-1-normal-medium text-gray-900">
              {CHAT_COPY.answerFailed}
            </p>
            {onResend !== null && (
              <Button variant="outlined" size="small" onClick={onResend}>
                {CHAT_COPY.retry}
              </Button>
            )}
          </div>
        </BotBubble>
      )}
    </div>
  );
}
