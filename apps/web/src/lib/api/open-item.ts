import { z } from 'zod';

import { api } from '@/lib/api/client';

/** 저장물 상세의 원문 보기에서 열 때 */
interface OpenFromDetail {
  entryPath: 'DETAIL';
}

/** 채팅의 관련 저장물에서 열 때 */
interface OpenFromChat {
  entryPath: 'CHAT';
  /** 누른 답변의 메시지 id — 채팅 탐색 성공률을 원문을 연 답변 수로 센다 (PRD 1절). 서버에는 선택 필드지만 채팅에서는 늘 보낸다 */
  messageId: number;
}

/** S-4 요청 — `entryPath` 는 누른 곳. 값 목록은 PRD OQ-07 이 닫히면 맞춘다 */
type OpenItemRequest = OpenFromDetail | OpenFromChat;

// S-4 `POST /api/v1/items/{itemId}/open` — 원문 열기(확인). 204, 본문 없음
// 처음 열면 확인으로 바뀌고, 이미 확인이면 그대로 둔다. 원문을 새 탭으로 먼저 연 뒤 keepalive 로 보낸다
const openItemResponseSchema = z.null();

/** 서버 「API 스펙 — 컬렉션」 S-4. 채팅과 컬렉션이 같이 부른다 */
const ITEM_API = {
  open: (itemId: number) => `/items/${itemId}/open`,
} as const;

export function openItem(itemId: number, request: OpenItemRequest) {
  return api.post(ITEM_API.open(itemId), openItemResponseSchema, {
    body: request,
    keepalive: true,
  });
}
