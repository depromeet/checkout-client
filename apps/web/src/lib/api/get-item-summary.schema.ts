import { z } from 'zod';

import {
  displayCategorySchema,
  itemCardSchema,
} from '@/lib/api/collection-item.schema';

const countSchema = z.object({ count: z.number().int().nonnegative() });

/** S-1 `categories` 의 한 칸 — 카테고리 진열대 (INSIGHT-03) */
export const summaryCategorySchema = displayCategorySchema.extend({
  /** 정리 중인 저장물은 세지 않는다 */
  count: z.number().int().nonnegative(),
  /** 그 카테고리에서 썸네일이 있는 가장 최근 저장물 1개의 썸네일. 하나도 없으면 null */
  thumbnailUrl: z.string().nullable(),
});

// S-1 `GET /api/v1/items/summary` — 현황 카드
// 저장물이 0개면 개수는 모두 0, recent 는 [], lastSavedAt 은 null. 네 값은 같은 시점에 읽는다
export const getItemSummarySchema = z.object({
  unconfirmed: z.object({
    count: z.number().int().nonnegative(),
    /** 미확인 저장물 중 가장 최근에 저장한 시각. 미확인이 없으면 null */
    lastSavedAt: z.iso.datetime().nullable(),
    /** 썸네일이 있는 미확인 저장물 중 가장 최근 1개의 썸네일 — 미확인 전체에서 찾는다. 없으면(미확인 0개 포함) null */
    thumbnailUrl: z.string().nullable(),
  }),
  /** 전체 개수. 0 이면 0개 화면을 그린다 */
  total: countSchema,
  bookmarked: countSchema,
  /** 최근 저장한 정보. 최근 저장순 최대 4개 — 남는 칸은 웹이 대체 그래픽으로 채운다 */
  recent: z.array(itemCardSchema).max(4),
  // ⚠️ 임시: 아래 세 값은 개발 서버에 아직 올라오지 않아 없으면 기본값을 쓴다 — 지금 화면은 쓰지 않는다.
  // 새 대시보드로 바꿀 때 기본값을 뺀다(#455, depromeet/checkout-server#363 · #401)
  /** 카테고리 진열대. 0개인 카테고리도 S-8 순서로 모두 온다. 정리 중인 저장물은 세지 않아 합이 `total` 보다 작을 수 있다 */
  categories: z.array(summaryCategorySchema).default([]),
  /** 확인이 필요한 정보 수. 0이면 배너를 두지 않는다 (IMPORT-04) */
  attentionCount: z.number().int().nonnegative().default(0),
  /** 정리 · 분류 중인 저장물 수. 1개 이상일 때만 현황을 5초마다 다시 받는다 (INSIGHT-01) */
  inProgressCount: z.number().int().nonnegative().default(0),
});

export type SummaryCategory = z.infer<typeof summaryCategorySchema>;
export type ItemSummary = z.infer<typeof getItemSummarySchema>;
