import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { ChatLoading } from '@/features/chat/components/ChatLoading';
import { ChatScreen } from '@/features/chat/components/ChatScreen';

// 챗봇 탭 (CHAT-01 ~ CHAT-07). 채팅 방 전체가 대화 하나에 기대어 경계도 하나다 — 하단 탭은 경계 밖(루트 레이아웃)
export default function ChatPage() {
  return (
    <QueryBoundary fallback={<ChatLoading />}>
      <ChatScreen />
    </QueryBoundary>
  );
}
