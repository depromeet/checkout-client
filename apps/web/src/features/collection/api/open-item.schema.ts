import { z } from 'zod';

/**
 * S-4 요청의 `entryPath` — 누른 곳. DETAIL 저장물 상세의 원문 보기, CHAT 채팅의 관련 저장물.
 * 값 목록은 PRD OQ-07 이 닫히면 맞춘다
 */
export const openEntryPathSchema = z.enum(['DETAIL', 'CHAT']);

// S-4 `POST /api/v1/items/{itemId}/open` — 원문 열기(확인). 204, 본문 없음
// 처음 열면 확인으로 바뀌고, 이미 확인이면 그대로 둔다. 원문을 새 탭으로 먼저 연 뒤 keepalive 로 보낸다
export const openItemResponseSchema = z.null();

export type OpenEntryPath = z.infer<typeof openEntryPathSchema>;
