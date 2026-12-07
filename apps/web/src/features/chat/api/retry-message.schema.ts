import { getMessageSchema } from '@/features/chat/api/get-message.schema';

// C-4 `POST /api/v1/chats/current/messages/{messageId}/retry` — 다시 묻기 (200)
// 응답은 C-3 과 같은 모양이다. 보통 message 가 GENERATING, 그 순간 하루 한도를 넘었으면 FAILED + LIMIT_EXCEEDED
export const retryMessageSchema = getMessageSchema;
