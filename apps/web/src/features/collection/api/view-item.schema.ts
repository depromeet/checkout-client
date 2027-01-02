import { z } from 'zod';

/**
 * S-11 요청의 `entryPath` — 들어온 곳. COLLECTION 전체 목록, CATEGORY 카테고리별 목록, BOOKMARK 북마크 목록,
 * IMPORT_DETAIL 가져오기 탭, ATTENTION 확인이 필요한 정보, DUPLICATE 이미 담은 것 안내의 [보러가기], CHAT 채팅 답변의 이미지
 */
export const viewEntryPathSchema = z.enum([
  'COLLECTION',
  'CATEGORY',
  'BOOKMARK',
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
