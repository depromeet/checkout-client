import { z } from 'zod';

import { platformSchema } from '@/lib/api/item.schema';

// 컬렉션 API(S-1 ~ S-11)가 같이 쓰는 조각 — 서버 `ItemDtos.kt` · spec `be/api-collection.md` 2절 "공통 모양"

/** A 제목 + 썸네일, B 제목만, C 제목 없음(링크만). 서버가 정한다 (PRD 4-3 카드 유형) */
export const itemCardTypeSchema = z.enum(['A', 'B', 'C']);

/**
 * 화면에 보이는 플랫폼 이름(예: "유튜브", "쿠팡"). 서버의 표에 없는 사이트면 주소의 사이트 이름 부분이다.
 * IP 주소처럼 도메인이 없는 주소는 null — 무엇으로 부를지는 PRD INSIGHT-05 `결정 필요` (be/api-collection.md 5절 3번)
 */
export const platformNameSchema = z.string().nullable();

/** S-8 의 `code`. 구성은 PRD PROCESS-02 '구성 · 분류 오류 카테고리 결정 필요'가 정해질 때까지 임시다 */
export const categoryCodeSchema = z.enum([
  'PLACE',
  'SHOPPING',
  'LIFESTYLE',
  'WORK_STUDY',
  'CONTENT',
  'DESIGN',
  'BENEFIT',
  'ETC',
]);

export const categorySchema = z.object({
  code: categoryCodeSchema,
  /** 화면에 보여 줄 이름 (예: "맛집·장소") */
  name: z.string(),
});

/**
 * 보여 주기만 하는 카테고리 (S-1 `categories` · S-15). `code` 는 늘어날 수 있어 정해진 목록으로 검사하지 않는다 —
 * 모르는 값이 와도 화면을 계속 보여 준다. 이름은 늘 응답의 `name` 을 쓴다 (spec be/api-collection.md 7절)
 */
export const displayCategorySchema = z.object({
  code: z.string(),
  name: z.string(),
});

/** 저장물 카드 (S-1 `recent` · S-2 `items`). 카테고리와 원문 주소는 넣지 않는다 (INSIGHT-04) */
export const itemCardSchema = z.object({
  itemId: z.number().int(),
  cardType: itemCardTypeSchema,
  title: z.string().nullable(),
  /** 없으면 null — 대체 이미지 */
  thumbnailUrl: z.string().nullable(),
  platform: platformSchema,
  /** C 유형 카드가 보여 준다 */
  platformName: platformNameSchema,
  /** 저장한 시각 */
  savedAt: z.iso.datetime(),
  /** 없으면 null. C 유형 카드가 보여 준다 */
  memo: z.string().nullable(),
  /** 거짓이면 "미확인" 표시 */
  confirmed: z.boolean(),
  bookmarked: z.boolean(),
});

export type ItemCardType = z.infer<typeof itemCardTypeSchema>;
export type CategoryCode = z.infer<typeof categoryCodeSchema>;
export type Category = z.infer<typeof categorySchema>;
export type DisplayCategory = z.infer<typeof displayCategorySchema>;
export type ItemCard = z.infer<typeof itemCardSchema>;
