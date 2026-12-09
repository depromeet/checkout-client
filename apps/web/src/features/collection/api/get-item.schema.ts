import { z } from 'zod';

import {
  categorySchema,
  platformNameSchema,
  platformSchema,
} from '@/features/collection/api/collection-item.schema';

/** PENDING 정리 전, PROCESSING 정리 중, DONE 정리 완료(재분류 중 포함), FAILED 정리 실패 */
export const processStatusSchema = z.enum([
  'PENDING',
  'PROCESSING',
  'DONE',
  'FAILED',
]);

/** 정리 실패 원인 (PRD 4-1). TEMPORARY 일시적 오류, ACCESS_DENIED 원문 접근 제한, DAILY_LIMIT 하루 한도 초과 */
export const failReasonSchema = z.enum([
  'TEMPORARY',
  'ACCESS_DENIED',
  'DAILY_LIMIT',
]);

/** [다시 정리하기] 버튼 상태 — 값의 뜻은 spec S-3 `retry` 표 */
export const retryStateSchema = z.enum([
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
  reclassify: reclassifyStateSchema,
  /** 카테고리가 있거나(찾았거나 직접 고름) · 재분류 중이거나 · 재분류한 적이 없으면 null */
  reclassifyResult: reclassifyResultSchema.nullable(),
});

export type ProcessStatus = z.infer<typeof processStatusSchema>;
export type FailReason = z.infer<typeof failReasonSchema>;
export type RetryState = z.infer<typeof retryStateSchema>;
export type ReclassifyState = z.infer<typeof reclassifyStateSchema>;
export type ReclassifyResult = z.infer<typeof reclassifyResultSchema>;
export type ItemDetail = z.infer<typeof getItemSchema>;
