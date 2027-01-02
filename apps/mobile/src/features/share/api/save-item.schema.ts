import { z } from 'zod';

import { dailyLimitSchema } from '@/features/share/api/daily-limit.schema';

// I-1 `POST /api/v1/items` — 링크 저장
// 새로 저장하면 201, 이미 저장한 링크면 200 이고 alreadySaved 가 참이다 (저장 개수에 세지 않는다)

/** 저장한 카드에서 확장이 쓰는 칸 — 서버 `ImportCardResponse`. 나머지 칸은 읽지 않는다 */
export const savedCardSchema = z.object({
  itemId: z.number(),
  /** 사용자가 넣은 링크. 글이 섞여 있었으면 뽑은 링크다 */
  originalUrl: z.string(),
  /** 정리 중에 먼저 채워질 수 있다. 지원하지 않는 링크는 사이트 이름이다 */
  title: z.string().nullable(),
  /** 처음 저장한 시각 */
  savedAt: z.iso.datetime({ offset: true }),
  /** 상태 칩. `PENDING` 정리 전, `PROCESSING` 정리 중(메모로 분류 중 포함), `FAILED` 정리 실패, null 정리 완료 */
  chip: z.enum(['PENDING', 'PROCESSING', 'FAILED']).nullable(),
  /** 참이면 메모로 분류 중 — 정리는 끝나 상세를 볼 수 있다 */
  reclassifying: z.boolean(),
});

export const saveItemSchema = z.object({
  /** 참이면 이미 저장한 링크 — 새로 만들지 않고 기존 저장물의 메모도 바꾸지 않는다 */
  alreadySaved: z.boolean(),
  /** 새로 저장했으면 새 카드, 이미 저장한 링크면 기존 저장물의 카드 */
  item: savedCardSchema,
  saveLimit: dailyLimitSchema,
});

export type SavedCard = z.infer<typeof savedCardSchema>;
export type SaveItemResult = z.infer<typeof saveItemSchema>;
