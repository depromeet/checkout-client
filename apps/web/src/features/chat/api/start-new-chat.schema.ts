import { z } from 'zod';

// C-5 `POST /api/v1/chats` — 새 대화 시작하기, 서버 「API 스펙 — 채팅」
// 응답 204 — 본문이 없다
export const startNewChatSchema = z.null();
