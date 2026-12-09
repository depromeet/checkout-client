/**
 * 대화가 비었을 때 (CHAT-05) — 저장물이 있으면 인사(시안 3015:29592), 0개면 담기 안내(시안 3012:60229).
 */
import { ChatGreeting } from '@/features/chat/components/ChatGreeting';
import { ChatNoSavedItems } from '@/features/chat/components/ChatNoSavedItems';

interface ChatWelcomeProps {
  hasSavedItems: boolean;
}

export function ChatWelcome({ hasSavedItems }: ChatWelcomeProps) {
  return hasSavedItems ? <ChatGreeting /> : <ChatNoSavedItems />;
}
