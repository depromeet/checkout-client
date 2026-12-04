import type { ImportCard } from '@/features/import/api/import-card.schema';
import { ApiError } from '@/lib/api/api-error';

/** 링크 저장(I-1) 실패를 화면 상태로 나눈 값. 안내 문구는 화면이 붙인다 */
export type SaveErrorKind =
  | 'invalidUrl'
  | 'urlTooLong'
  | 'memoTooLong'
  | 'limitExceeded'
  | 'consentRequired'
  | 'unknown';

// 서버 `be/api-import.md` I-1 에러 표 · 판정 순서의 403
const SAVE_ERROR_BY_CODE = new Map<string, SaveErrorKind>([
  ['ITEM_INVALID_URL', 'invalidUrl'],
  ['ITEM_URL_TOO_LONG', 'urlTooLong'],
  ['ITEM_MEMO_TOO_LONG', 'memoTooLong'],
  ['ITEM_SAVE_LIMIT_EXCEEDED', 'limitExceeded'],
  ['AUTH_TERMS_AGREEMENT_REQUIRED', 'consentRequired'],
]);

/** 서버가 준 에러 코드로 나누고, 코드가 없거나(연결 끊김 · 시간 초과) 모르는 코드면 `unknown` — 저장 실패 안내 */
export function toSaveErrorKind(error: unknown): SaveErrorKind {
  if (!(error instanceof ApiError) || error.code === null) return 'unknown';
  return SAVE_ERROR_BY_CODE.get(error.code) ?? 'unknown';
}

/** I-5 가 한 번에 받는 ID 수 (1~50) */
export const STATUS_IDS_MAX = 50;

const POLLING_CHIPS: ReadonlySet<ImportCard['chip']> = new Set([
  'PENDING',
  'PROCESSING',
]);

/** 정리 상태를 5초마다 확인할 카드 — 정리 전 · 정리 중(재분류 중 포함)만. 정리 실패 · 칩 없음은 더 바뀌지 않는다 */
export function pollingItemIds(cards: readonly ImportCard[]): number[] {
  return cards
    .filter((card) => POLLING_CHIPS.has(card.chip))
    .map((card) => card.itemId)
    .slice(0, STATUS_IDS_MAX);
}
