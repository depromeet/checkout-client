import type { ImportItemsPage } from '@/features/import/api/get-import-items.schema';
import type { ImportStatus } from '@/features/import/api/get-import-status.schema';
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

// ── 목록 캐시 계산 ─────────────────────────────────────
// 저장 · 다시 정리 · 상태 확인은 목록을 다시 받지 않고 받은 카드를 목록에 바로 넣는다 (스펙 I-2 "목록을 다시 부르지 않는다").
// 훅은 이 함수의 결과를 캐시에 넣기만 한다 (C-44)

/** 새로 저장한 카드를 첫 쪽 맨 위에 붙인다. 같은 ID 가 이미 있으면 그 자리에서 뺀다 (PRD 4-1 화면 상태 '저장 성공') */
export function prependToPages(
  pages: readonly ImportItemsPage[],
  card: ImportCard,
): ImportItemsPage[] {
  return pages.map((page, index) => {
    const rest = page.items.filter((item) => item.itemId !== card.itemId);
    return { ...page, items: index === 0 ? [card, ...rest] : rest };
  });
}

/** 같은 ID 의 카드를 받은 카드로 바꿔 끼운다. 목록에 없는 카드는 더하지 않는다 */
export function replaceInPages(
  pages: readonly ImportItemsPage[],
  cards: readonly ImportCard[],
): ImportItemsPage[] {
  const byId = new Map(cards.map((card) => [card.itemId, card]));
  return pages.map((page) => ({
    ...page,
    items: page.items.map((item) => byId.get(item.itemId) ?? item),
  }));
}

/** 정리 · 분류가 끝난 카드를 뺀다 */
export function removeFromPages(
  pages: readonly ImportItemsPage[],
  itemIds: readonly number[],
): ImportItemsPage[] {
  const removed = new Set(itemIds);
  return pages.map((page) => ({
    ...page,
    items: page.items.filter((item) => !removed.has(item.itemId)),
  }));
}

export interface StatusChanges {
  /** 목록에 남아 있다가 이번에 정리가 끝난 카드 — 정리 완료를 알린다 */
  completedItemIds: number[];
  /**
   * 목록에서 칩이 있던 카드가 칩 없이(정리가 끝난 미분류) 왔는지 — 있으면 미분류 목록에도 들어가야 해서 그 목록을 다시 받는다.
   * 카드가 목록에서 빠지는 시점은 PRD OQ-48 — 정해지면 여기를 다시 본다
   */
  refetchUnclassified: boolean;
}

/**
 * 정리 상태 확인(I-5) 응답을 지금 목록 캐시와 비교해, 이번 응답으로 새로 바뀐 것만 고른다 (C-18).
 * 같은 응답을 두 번 반영해도 두 번째는 고를 것이 없다 — 끝난 카드는 첫 번째에 목록에서 빠지고, 미분류 카드는 이미 칩이 없다
 */
export function statusChanges(
  listCards: readonly ImportCard[],
  status: ImportStatus,
): StatusChanges {
  const chipById = new Map(listCards.map((card) => [card.itemId, card.chip]));
  return {
    completedItemIds: status.completedItemIds.filter((itemId) =>
      chipById.has(itemId),
    ),
    refetchUnclassified: status.items.some(
      (card) =>
        card.chip === null &&
        chipById.has(card.itemId) &&
        chipById.get(card.itemId) !== null,
    ),
  };
}

// ── 한도 ─────────────────────────────────────────────

/**
 * 한도가 다시 채워지는 시각(`resetAt`)이 지난 뒤 한도를 다시 받기까지 더 기다리는 시간.
 * 서버와 시계가 조금 어긋나도 채워진 뒤의 값을 받게 한다
 */
export const LIMIT_RESET_DELAY_MS = 1_000;

/** 한도가 다시 채워질 때까지 남은 시간(ms). 이미 지났으면 더 기다리는 시간만 */
export function msUntilReset(resetAt: string, now: number): number {
  return Math.max(Date.parse(resetAt) - now, 0) + LIMIT_RESET_DELAY_MS;
}
