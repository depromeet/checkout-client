import {
  type CurrentChatPage,
  getCurrentChatSchema,
} from '@/features/chat/api/get-current-chat.schema';
import {
  getMessageSchema,
  type MessageResult,
} from '@/features/chat/api/get-message.schema';
import {
  CHAT_ENTRY_PATH,
  openItemSchema,
} from '@/features/chat/api/open-item.schema';
import { retryMessageSchema } from '@/features/chat/api/retry-message.schema';
import {
  sendMessageSchema,
  type SendMessageResult,
} from '@/features/chat/api/send-message.schema';
import { startNewChatSchema } from '@/features/chat/api/start-new-chat.schema';
import { api } from '@/lib/api/client';

// 채팅이 부르는 서버 API — 주소를 정하고 부른 뒤 응답 스키마로 검사한 값을 돌려준다.
// 캐시 · 다시 부르기는 쿼리 훅(chat-queries.ts)이, 판단은 utils.ts 가 한다.

// 서버 「API 스펙 — 채팅」 C-1 ~ C-5. 프리런칭은 회원당 대화가 하나라 `current` 로 부른다
export const CHAT_API = {
  current: '/chats/current',
  messages: '/chats/current/messages',
  message: (messageId: number) => `/chats/current/messages/${messageId}`,
  retry: (messageId: number) => `/chats/current/messages/${messageId}/retry`,
  newChat: '/chats',
} as const;

// 서버 「API 스펙 — 컬렉션」 S-4. 채팅에서 관련 저장물을 누르면 채팅 API 가 아니라 이것을 부른다 (채팅 스펙 4절)
export const ITEM_API = {
  open: (itemId: number) => `/items/${itemId}/open`,
} as const;

/** 한 번에 받을 메시지 수 — 서버 기본값과 같다 (최대 100) */
export const CHAT_PAGE_SIZE = 50;

interface GetCurrentChatParams {
  /** 이 메시지보다 앞의 것을 받는다. 첫 쪽(가장 최근)은 null */
  before: number | null;
  signal: AbortSignal;
}

/** C-1 채팅 화면 불러오기 */
export function getCurrentChat({
  before,
  signal,
}: GetCurrentChatParams): Promise<CurrentChatPage> {
  return api.get(CHAT_API.current, getCurrentChatSchema, {
    query: { before, limit: CHAT_PAGE_SIZE },
    signal,
  });
}

/** C-3 답변 하나 다시 불러오기 */
export function getMessage(
  messageId: number,
  signal: AbortSignal,
): Promise<MessageResult> {
  return api.get(CHAT_API.message(messageId), getMessageSchema, { signal });
}

/** C-2 질문 보내기 (201). 하루 한도를 넘어도 에러가 아니라 답변이 FAILED + LIMIT_EXCEEDED 로 온다 */
export function sendMessage(content: string): Promise<SendMessageResult> {
  return api.post(CHAT_API.messages, sendMessageSchema, { body: { content } });
}

/** C-4 다시 묻기 — 응답은 C-3 과 같은 모양이다 */
export function retryMessage(messageId: number): Promise<MessageResult> {
  return api.post(CHAT_API.retry(messageId), retryMessageSchema);
}

/** C-5 새 대화 시작하기 (204) */
export function startNewChat(): Promise<null> {
  return api.post(CHAT_API.newChat, startNewChatSchema);
}

/** S-4 원문 열기 (204). 새 탭을 연 뒤 보내므로 페이지를 떠나도 끝까지 가게 keepalive 로 보낸다 */
export function openItem(savedItemId: number): Promise<null> {
  return api.post(ITEM_API.open(savedItemId), openItemSchema, {
    body: { entryPath: CHAT_ENTRY_PATH },
    keepalive: true,
  });
}
