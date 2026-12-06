import { z } from 'zod';

import {
  dailyLimitSchema,
  messageSchema,
} from '@/features/chat/api/chat-message.schema';

// C-3 `GET /api/v1/chats/current/messages/{messageId}` — 답변 하나 다시 불러오기
export const getMessageSchema = z.object({
  message: messageSchema,
  dailyLimit: dailyLimitSchema,
  /** 참이면 정리 전 · 정리 중인 저장물이 있다 — C-1 과 같은 값 (서버 답변 12/2 1번) */
  hasProcessingItems: z.boolean(),
});

export type MessageResult = z.infer<typeof getMessageSchema>;
