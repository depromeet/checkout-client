import { z } from 'zod';

import {
  dailyLimitSchema,
  messageSchema,
} from '@/features/chat/api/chat-message.schema';

// C-2 `POST /api/v1/chats/current/messages` — 질문 보내기 (201)
// 하루 한도를 넘어도 에러가 아니라 201 이고, answer 가 FAILED + LIMIT_EXCEEDED 로 온다
export const sendMessageSchema = z.object({
  chatId: z.number(),
  question: messageSchema,
  /** 보통 GENERATING — 이 id 로 C-3 을 다시 부른다 */
  answer: messageSchema,
  dailyLimit: dailyLimitSchema,
  /** 참이면 정리 전 · 정리 중인 저장물이 있다 — C-1 과 같은 값 (서버 답변 12/2 1번) */
  hasProcessingItems: z.boolean(),
});

export type SendMessageResult = z.infer<typeof sendMessageSchema>;
