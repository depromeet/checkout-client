import { z } from 'zod';

// 저장(I-1) · 오늘 남은 한도(I-4)가 같이 쓰는 조각 — 서버 `ImportDtos.kt` 의 `ItemDailyLimitResponse`

/** 하루 한도. 저장은 20 */
export const dailyLimitSchema = z.object({
  /** 오늘 쓴 횟수 */
  used: z.number().int(),
  limit: z.number().int(),
  /** 다시 채워지는 시각 — 한국 시간 자정 */
  resetAt: z.iso.datetime({ offset: true }),
});

export type DailyLimit = z.infer<typeof dailyLimitSchema>;
