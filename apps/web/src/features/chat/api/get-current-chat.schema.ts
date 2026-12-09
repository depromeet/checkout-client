import { z } from 'zod';

import {
  dailyLimitSchema,
  messageSchema,
} from '@/features/chat/api/chat-message.schema';

// C-1 `GET /api/v1/chats/current?before=&limit=` — 채팅 화면 불러오기
export const getCurrentChatSchema = z.object({
  /** 아직 질문한 적이 없으면 null 이고 messages 는 빈 배열 */
  chatId: z.number().nullable(),
  /** 거짓이면 저장물 0개 화면, 전송 버튼을 끈다 */
  hasSavedItems: z.boolean(),
  /** 참이면 정리 전 · 정리 중인 저장물이 있다 — 정리 중 안내 */
  hasProcessingItems: z.boolean(),
  dailyLimit: dailyLimitSchema,
  /** 오래된 것부터 */
  messages: z.array(messageSchema),
  /** 더 앞의 메시지가 있는지 */
  hasMore: z.boolean(),
});

export type CurrentChatPage = z.infer<typeof getCurrentChatSchema>;
