import { z } from 'zod';

// S-4 `POST /api/v1/items/{itemId}/open` — 원문 열기 (확인), 서버 「API 스펙 — 컬렉션」
// 응답 204 — 본문이 없다
export const openItemSchema = z.null();

/** 누른 곳 — 채팅의 관련 저장물은 `CHAT` (채팅 스펙 4절과 같은 값) */
export const CHAT_ENTRY_PATH = 'CHAT';
