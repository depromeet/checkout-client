import { z } from 'zod';

// S-10 `DELETE /api/v1/items/{itemId}` — 저장물 삭제. 204, 본문 없음
// 이미 지운 내 저장물을 다시 지워도 204, 다른 회원의 저장물이면 404 ITEM_NOT_FOUND
export const deleteItemResponseSchema = z.null();
