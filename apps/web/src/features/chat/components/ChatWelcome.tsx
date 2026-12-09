/**
 * 대화가 비었을 때 (CHAT-05) — 저장물이 있으면 인사(시안 3015:29592), 0개면 담기 안내(시안 3012:60229).
 */
import { ChatGreeting } from '@/features/chat/components/ChatGreeting';
import { ChatNoSavedItems } from '@/features/chat/components/ChatNoSavedItems';

interface ChatWelcomeProps {
  hasSavedItems: boolean;
  /** 저장물 0개 화면의 [첫 링크 담기] 시트에서 새로 담았을 때 */
  onFirstLinkSaved: () => void;
  /** 동의를 철회한 동안 시트의 [링크 담기]를 눌렀을 때 — 화면이 안내 창을 띄운다 (COMMON-03) */
  onConsentRequired: () => void;
}

export function ChatWelcome({
  hasSavedItems,
  onFirstLinkSaved,
  onConsentRequired,
}: ChatWelcomeProps) {
  return hasSavedItems ? (
    <ChatGreeting />
  ) : (
    <ChatNoSavedItems
      onFirstLinkSaved={onFirstLinkSaved}
      onConsentRequired={onConsentRequired}
    />
  );
}
