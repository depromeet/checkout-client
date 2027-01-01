import { z } from 'zod';

/**
 * S-11 요청의 `entryPath` — 들어온 곳. DASHBOARD 현황의 최근 저장한 정보, COLLECTION 목록,
 * CATEGORY 카테고리별 목록, IMPORT_DETAIL 가져오기 탭, DUPLICATE 이미 담은 것 안내의 [보러가기].
 * 값은 서버 제안이고 PRD OQ-07 이 닫히면 맞춘다
 */
export const viewEntryPathSchema = z.enum([
  'DASHBOARD',
  'COLLECTION',
  'CATEGORY',
  'IMPORT_DETAIL',
  'DUPLICATE',
]);

// S-11 `POST /api/v1/items/{itemId}/view` — 조회 기록. 204, 본문 없음. 상세에 들어올 때 한 번만 보낸다
export const viewItemResponseSchema = z.null();

export type ViewEntryPath = z.infer<typeof viewEntryPathSchema>;
