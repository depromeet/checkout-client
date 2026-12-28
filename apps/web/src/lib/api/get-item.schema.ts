import { z } from 'zod';

import {
  categorySchema,
  platformNameSchema,
} from '@/lib/api/collection-item.schema';
import { failReasonSchema, platformSchema } from '@/lib/api/item.schema';

/** PENDING 정리 전, PROCESSING 정리 중, DONE 정리 완료(재분류 중 포함), FAILED 정리 실패 */
export const processStatusSchema = z.enum([
  'PENDING',
  'PROCESSING',
  'DONE',
  'FAILED',
]);

/** [다시 정리하기] 버튼 상태 — 값의 뜻은 spec S-3 `retry` 표 */
export const retryStateSchema = z.enum([
  'IN_PROGRESS',
  'HIDDEN',
  'WAIT_NEXT_DAY',
  'LIMIT_REACHED',
  'AVAILABLE',
]);

/** 재분류 버튼 상태 — 값의 뜻은 spec S-3 `reclassify` 표 */
export const reclassifyStateSchema = z.enum([
  'HIDDEN',
  'NOT_READY',
  'IN_PROGRESS',
  'MEMO_NOT_CHANGED',
  'LIMIT_REACHED',
  'AVAILABLE',
]);

/** 마지막 자동 분류 결과 — NOT_FOUND 재료가 없어 미분류로 끝남, ERROR 오류로 끝나 기타로 둠 (spec S-3, PRD 4-1 화면 상태) */
export const reclassifyResultSchema = z.enum(['NOT_FOUND', 'ERROR']);

// S-3 `GET /api/v1/items/{itemId}` — 저장물 상세. 정리 상태와 관계없이 준다. 조회 기록은 남기지 않는다(S-11)
// 404 ITEM_NOT_FOUND — 없는 저장물, 다른 회원의 저장물, 지운 저장물
export const getItemSchema = z.object({
  itemId: z.number().int(),
  title: z.string().nullable(),
  thumbnailUrl: z.string().nullable(),
  platform: platformSchema,
  platformName: platformNameSchema,
  savedAt: z.iso.datetime(),
  /** 원문 보기로 여는 주소. 시작 시점이 있는 유튜브 영상이면 서버가 `t=N` 을 붙여 준다 */
  originalUrl: z.string(),
  confirmed: z.boolean(),
  bookmarked: z.boolean(),
  memo: z.string().nullable(),
  /** null 이면 "미분류" */
  category: categorySchema.nullable(),
  processStatus: processStatusSchema,
  /** 정리 실패가 아니면 null */
  failReason: failReasonSchema.nullable(),
  retry: retryStateSchema,
  /** 참이면 "링크만 담아둔 정보예요." 안내. 정리 실패 저장물은 거짓이다 */
  linkOnly: z.boolean(),
  /** LINK · IMAGE. 늘어날 수 있어 정해진 목록으로 검사하지 않는다. 서버에 올라오기 전에는 오지 않아 링크로 본다 */
  itemType: z.string().default('LINK'),
  /** AI 가 만든 요약. 없으면 null. 서버에 올라오기 전에는 오지 않는다 (depromeet/checkout-server#386) */
  summary: z.string().nullable().default(null),
  /** 내용을 읽지 못한 링크 · 이미지. 링크는 `linkOnly` 와 같다. 서버에 올라오기 전에는 오지 않는다 */
  contentUnreadable: z.boolean().default(false),
  reclassify: reclassifyStateSchema,
  /** 카테고리가 있거나(찾았거나 직접 고름) · 재분류 중이거나 · 재분류한 적이 없으면 null */
  reclassifyResult: reclassifyResultSchema.nullable(),
});

export type ProcessStatus = z.infer<typeof processStatusSchema>;
export type RetryState = z.infer<typeof retryStateSchema>;
export type ReclassifyState = z.infer<typeof reclassifyStateSchema>;
export type ReclassifyResult = z.infer<typeof reclassifyResultSchema>;
export type ItemDetail = z.infer<typeof getItemSchema>;
