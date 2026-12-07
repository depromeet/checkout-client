import { z } from 'zod';

/** 메모 최대 길이 — 앞뒤 공백을 뺀 뒤 JS `length` 기준 (IMPORT-01, 서버 `SavedItem.MEMO_MAX`) */
export const MEMO_MAX_LENGTH = 200;

// S-6 `POST /api/v1/items/{itemId}/memo` — 메모 쓰기 · 고치기 · 지우기 (200)
// 요청 `{ memo }` 의 키는 필수다. null · 빈 문자열 · 공백만이면 지운다
// 400 ITEM_MEMO_TOO_LONG, 403 AUTH_TERMS_AGREEMENT_REQUIRED, 404 ITEM_NOT_FOUND, 409 ITEM_MEMO_NOT_EDITABLE(정리 전 · 정리 중)
export const updateItemMemoSchema = z.object({
  /** 저장된 메모. 앞뒤 공백을 뺀 값이고, 지웠으면 null */
  memo: z.string().nullable(),
});

export type UpdateItemMemoResult = z.infer<typeof updateItemMemoSchema>;
