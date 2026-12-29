import { z } from 'zod';

import {
  displayCategorySchema,
  itemCardSchema,
} from '@/lib/api/collection-item.schema';
import { processStatusSchema } from '@/lib/api/get-item.schema';

/** S-2 `filter`. ALL 전체(기본), UNCONFIRMED 미확인, BOOKMARKED 북마크 */
export const itemFilterSchema = z.enum(['ALL', 'UNCONFIRMED', 'BOOKMARKED']);

/** 전체 · 카테고리 목록의 탭 — S-2 `itemType` 으로 보내는 값 */
export type ItemTypeFilter = 'LINK' | 'IMAGE';

/**
 * 목록을 거르는 조건 — S-2 에 그대로 보내고 쿼리 키에도 넣는다. 거르지 않는 조건은 칸을 빼 둔다:
 * 키에 null 을 남기지 않고(C-23), 조건 일부만 적은 키로 그 조건을 가진 목록을 모두 고른다
 */
export interface ListConditions {
  /** S-8 의 `code` */
  category?: string;
  itemType?: ItemTypeFilter;
  /** false 면 미확인만 */
  confirmed?: false;
}

/**
 * 목록 카드 (spec be/api-collection.md 7절 "저장물 카드에 더하는 필드").
 * ⚠️ 임시: 새 목록이 쓰는 값이라, 서버에 모두 올라올 때까지 없으면 기본값을 쓴다 — 지금 목록은 쓰지 않는다.
 * 새 목록으로 바꿀 때 기본값을 뺀다(#449, depromeet/checkout-server#363)
 */
export const listCardSchema = itemCardSchema.extend({
  /** LINK · IMAGE. 늘어날 수 있어 정해진 목록으로 검사하지 않는다 — 모르는 값은 링크처럼 그린다 */
  itemType: z.string().default('LINK'),
  /** 저장한 원문 주소. 메모도 플랫폼 이름도 없는 C 유형 카드가 보여 준다 */
  originalUrl: z.string().default(''),
  /** 정리 중이면 null. 정리 중인지는 이 값이 아니라 `processStatus` 로 본다 */
  category: displayCategorySchema.nullable().default(null),
  processStatus: processStatusSchema.default('DONE'),
});

/** S-2 `counts` — 링크 · 이미지 탭의 개수와 "미확인만 보기"를 누를 수 있는지. 첫 페이지에만 온다 */
export const listCountsSchema = z.object({
  /** 탭과 "미확인만 보기"를 보지 않고 센다 */
  link: z.number().int().nonnegative(),
  image: z.number().int().nonnegative(),
  /** 지금 탭 안의 미확인 */
  unconfirmed: z.number().int().nonnegative(),
});

// S-2 `GET /api/v1/items?filter=&category=&itemType=&confirmed=&cursor=&size=` — 목록. 세 목록 모두 최근 저장순(북마크 목록도 저장한 시각 순)
export const getItemsSchema = z.object({
  /** 고른 조건을 모두 만족하는 개수. 첫 페이지(cursor 없이 부름)에만 오고, 이어 받는 페이지는 null */
  count: z.number().int().nonnegative().nullable(),
  /** `count` 처럼 첫 페이지에만 온다. ⚠️ 임시: 서버에 올라오기 전에는 오지 않아 null 로 둔다(#449, depromeet/checkout-server#384) */
  counts: listCountsSchema.nullable().default(null),
  items: z.array(listCardSchema),
  /** 다음 페이지 커서. null 이면 끝. 해석하지 않고 그대로 돌려보낸다 */
  nextCursor: z.string().nullable(),
});

export type ItemFilter = z.infer<typeof itemFilterSchema>;
export type ListCard = z.infer<typeof listCardSchema>;
export type ListCounts = z.infer<typeof listCountsSchema>;
export type ItemPage = z.infer<typeof getItemsSchema>;
