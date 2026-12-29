/**
 * 대화가 있는데 저장물이 0개일 때 입력창 위 안내 — 동의 철회 안내와 같은 상자(`Alert`, 시안 4542:8399)에 문구와 [정보 담기] (PRD CHAT-05).
 */
import { Alert } from '@/components/alert/Alert';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { ChatAddItemLink } from '@/features/chat/components/ChatAddItemLink';

export function ChatNoSavedItemsNotice() {
  return (
    <Alert
      action={
        <ChatAddItemLink size="small">{CHAT_COPY.addItem}</ChatAddItemLink>
      }
    >
      {CHAT_COPY.noSavedItemsNotice}
    </Alert>
  );
}
