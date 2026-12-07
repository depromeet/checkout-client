import { z } from 'zod';

// 가져오기 API(I-1 ~ I-5)가 같이 쓰는 조각 — 서버 `ImportDtos.kt` 의 `ImportCardResponse` · `ItemDailyLimitResponse`

/** 플랫폼 종류. 화면에 보이는 이름은 `platformName` 이다 */
export const platformSchema = z.enum(['YOUTUBE', 'BLOG', 'NOTION', 'OTHER']);

/** 상태 칩. `PENDING` 정리 전, `PROCESSING` 정리 중(재분류 중 포함), `FAILED` 정리 실패 */
export const importChipSchema = z.enum(['PENDING', 'PROCESSING', 'FAILED']);

/** 정리 실패 원인. `TEMPORARY` 일시적 오류, `ACCESS_DENIED` 원문 접근 제한, `DAILY_LIMIT` 하루 정리 한도 초과 */
export const failReasonSchema = z.enum([
  'TEMPORARY',
  'ACCESS_DENIED',
  'DAILY_LIMIT',
]);

/** 정리 상태 카드 */
export const importCardSchema = z.object({
  itemId: z.number(),
  /** 사용자가 넣은 링크. 글이 섞여 있었으면 뽑은 링크다 */
  originalUrl: z.string(),
  /** 정리 중에 먼저 채워질 수 있다. 지원하지 않는 링크는 사이트 이름이다 */
  title: z.string().nullable(),
  platform: platformSchema,
  /** 화면에 보이는 플랫폼 이름. IP 주소처럼 도메인이 없는 주소는 null */
  platformName: z.string().nullable(),
  /** null 이면 칩 없음 — 정리가 끝난 미분류 카드 */
  chip: importChipSchema.nullable(),
  /** chip 이 FAILED 일 때만 있다 */
  failReason: failReasonSchema.nullable(),
  /** 참이면 [다시 정리]를 누를 수 있다 */
  retryable: z.boolean(),
  /** 정리 시작 시점("방금 전", "3분 전")의 기준 */
  requestedAt: z.iso.datetime({ offset: true }),
  /** 처음 저장한 시각 */
  savedAt: z.iso.datetime({ offset: true }),
  /** 참이면 "링크만 저장된 자료예요. 메모를 입력해주세요." 안내 */
  memoNeeded: z.boolean(),
  /** 참이면 재분류 중 — chip 은 PROCESSING 이고 "카테고리 분류 중"이 메모 안내보다 먼저다 */
  reclassifying: z.boolean(),
});

/** 하루 한도. 저장 20, 다시 정리 5, 재분류 5 */
export const itemDailyLimitSchema = z.object({
  /** 오늘 쓴 횟수 */
  used: z.number().int(),
  limit: z.number().int(),
  /** 다시 채워지는 시각 — 한국 시간 자정 */
  resetAt: z.iso.datetime({ offset: true }),
});

export type Platform = z.infer<typeof platformSchema>;
export type ImportChip = z.infer<typeof importChipSchema>;
export type FailReason = z.infer<typeof failReasonSchema>;
export type ImportCard = z.infer<typeof importCardSchema>;
export type ItemDailyLimit = z.infer<typeof itemDailyLimitSchema>;
