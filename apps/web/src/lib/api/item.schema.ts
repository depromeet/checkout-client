import { z } from 'zod';

// 가져오기(I-1 ~ I-5) · 컬렉션(S-1 ~ S-11) 응답이 같이 쓰는 저장물 값 — 서버 `core/item` 의 `Platform` · `ItemFailReason`

/** 플랫폼 종류. 화면에 보이는 이름은 `platformName` 이다 */
export const platformSchema = z.enum(['YOUTUBE', 'BLOG', 'NOTION', 'OTHER']);

/** 정리 실패 원인 (PRD 4-1). `TEMPORARY` 일시적 오류, `ACCESS_DENIED` 원문 접근 제한, `DAILY_LIMIT` 하루 정리 한도 초과 */
export const failReasonSchema = z.enum([
  'TEMPORARY',
  'ACCESS_DENIED',
  'DAILY_LIMIT',
]);

export type Platform = z.infer<typeof platformSchema>;
export type FailReason = z.infer<typeof failReasonSchema>;
