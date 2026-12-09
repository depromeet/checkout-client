import { z } from 'zod';

// S-5 `POST` 켜기 · `DELETE` 끄기 `/api/v1/items/{itemId}/bookmark` — 204, 본문 없음
// 이미 그 상태여도 204. 같은 저장물의 요청은 앞 요청의 응답을 받은 뒤 보낸다
export const bookmarkItemResponseSchema = z.null();
