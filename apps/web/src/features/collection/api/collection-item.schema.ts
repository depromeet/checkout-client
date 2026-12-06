import { z } from 'zod';

// 컬렉션 API(S-1 ~ S-11)가 같이 쓰는 조각 — 서버 `ItemDtos.kt` · spec `be/api-collection.md` 2절 "공통 모양"

/** 화면에 보이는 이름은 `platformName` 이다 */
export const platformSchema = z.enum(['YOUTUBE', 'BLOG', 'NOTION', 'OTHER']);

/** A 제목 + 썸네일, B 제목만, C 제목 없음(링크만). 서버가 정한다 (PRD 4-3 카드 유형) */
export const itemCardTypeSchema = z.enum(['A', 'B', 'C']);

/**
 * 화면에 보이는 플랫폼 이름(예: "유튜브", "쿠팡"). 서버의 표에 없는 사이트면 주소의 사이트 이름 부분이다.
 * IP 주소처럼 도메인이 없는 주소는 null — 무엇으로 부를지는 spec 5절 3번 (논의)
 */
export const platformNameSchema = z.string().nullable();

/** S-8 의 `code`. 구성은 PRD PROCESS-02 '구성 논의'가 닫힐 때까지 임시다 */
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

export type Platform = z.infer<typeof platformSchema>;
export type ItemCardType = z.infer<typeof itemCardTypeSchema>;
export type CategoryCode = z.infer<typeof categoryCodeSchema>;
export type Category = z.infer<typeof categorySchema>;
export type ItemCard = z.infer<typeof itemCardSchema>;
