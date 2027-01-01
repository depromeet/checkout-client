import { z } from 'zod';

/**
 * S-11 요청의 `entryPath` — 들어온 곳. DASHBOARD 현황의 최근 저장한 정보, COLLECTION 목록,
 * CATEGORY 카테고리별 목록, IMPORT_DETAIL 가져오기 탭, ATTENTION 확인이 필요한 정보,
 * DUPLICATE 이미 담은 것 안내의 [보러가기], CHAT 채팅 답변의 이미지. 값은 서버 제안이고 PRD OQ-07 이 닫히면 맞춘다.
 * 서버가 모르는 값을 받으면 기록만 건너뛰고 204 다 — 먼저 보내도 된다
 */
export const viewEntryPathSchema = z.enum([
  'DASHBOARD',
  'COLLECTION',
  'CATEGORY',
  'IMPORT_DETAIL',
  'ATTENTION',
  'DUPLICATE',
  'CHAT',
]);

// S-11 `POST /api/v1/items/{itemId}/view` — 조회 기록. 204, 본문 없음. 상세에 들어올 때 한 번만 보낸다
export const viewItemResponseSchema = z.null();

export type ViewEntryPath = z.infer<typeof viewEntryPathSchema>;

export interface ViewItemRequest {
  entryPath: ViewEntryPath;
  /** 이미지를 연 답변의 메시지 id — 채팅 탐색 성공률을 답변 수로 센다 (PRD 1절). 채팅에서 열지 않았으면 null */
  messageId: number | null;
}
