/**
 * 완료된 답변 — 답변 글 · 관련 저장물(사이 14), 그 아래 8 에 정리 중 안내 (시안 2798:19777 · 2798:19983)
 */
import { AnswerContent } from '@/features/chat/components/AnswerContent';
import { BotBubble } from '@/features/chat/components/BotBubble';
import { ProcessingNotice } from '@/features/chat/components/ProcessingNotice';
import { RelatedItemList } from '@/features/chat/components/RelatedItemList';
import type { ChatMessage } from '@/lib/api/chat-message.schema';

interface AnswerDoneProps {
  message: ChatMessage;
  /** 정리 중 안내를 붙일까 — `shouldShowProcessingNotice` 이고 이 답변이 마지막일 때 */
  showProcessingNotice: boolean;
}

export function AnswerDone({ message, showProcessingNotice }: AnswerDoneProps) {
  return (
    <BotBubble>
      <div className="flex w-full flex-col gap-8">
        <div className="flex w-full flex-col gap-14">
          <AnswerContent content={message.content} />
          {message.references.length > 0 && (
            <RelatedItemList
              messageId={message.id}
              references={message.references}
            />
          )}
        </div>
        {showProcessingNotice && <ProcessingNotice />}
      </div>
    </BotBubble>
  );
}
