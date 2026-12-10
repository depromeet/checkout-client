import { z } from 'zod';

import { failReasonSchema, platformSchema } from '@/lib/api/item.schema';

// 가져오기 API(I-1 ~ I-5)가 같이 쓰는 조각 — 서버 `ImportDtos.kt` 의 `ImportCardResponse` · `ItemDailyLimitResponse`

/** 상태 칩. `PENDING` 정리 전, `PROCESSING` 정리 중(재분류 중 포함), `FAILED` 정리 실패 */
export const importChipSchema = z.enum(['PENDING', 'PROCESSING', 'FAILED']);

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
  /**
   * 참이면 컬렉션에 들어가 있다 — 정리가 끝난 미분류도 참이다(재분류 중이라 chip 이 PROCESSING 이어도 같다).
   * 이미 저장한 링크 팝업의 [보러가기]가 이것으로 상세와 가져오기 목록을 가른다(스펙 I-1).
   * 스펙이 "참이면 … 이다"로 늘 참 · 거짓 둘 중 하나로 정의하고 서버 DTO 도 `Boolean`(null 아님)이라 nullable 로 두지 않는다
   */
  inCollection: z.boolean(),
});

/** 하루 한도. 저장 20, 다시 정리 5, 재분류 5 */
export const itemDailyLimitSchema = z.object({
  /** 오늘 쓴 횟수 */
  used: z.number().int(),
  limit: z.number().int(),
  /** 다시 채워지는 시각 — 한국 시간 자정 */
  resetAt: z.iso.datetime({ offset: true }),
});

/** 정리 상태 두 목록의 전체 개수 — 탭에 보인다 (I-2 · I-5 `counts`, PRD 4-1 '정리가 끝나지 않은 저장물') */
export const importCountsSchema = z.object({
  /** 전체 */
  all: z.number().int(),
  /** 미분류 */
  unclassified: z.number().int(),
});

export type ImportChip = z.infer<typeof importChipSchema>;
export type ImportCard = z.infer<typeof importCardSchema>;
export type ItemDailyLimit = z.infer<typeof itemDailyLimitSchema>;
export type ImportCounts = z.infer<typeof importCountsSchema>;
