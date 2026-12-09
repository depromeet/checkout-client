import type { ImportItemsPage } from '@/features/import/api/get-import-items.schema';
import type { ImportStatus } from '@/features/import/api/get-import-status.schema';
import type {
  ImportCard,
  ImportChip,
  ImportCounts,
  ItemDailyLimit,
} from '@/features/import/api/import-card.schema';
import { ApiError } from '@/lib/api/api-error';
import type { FailReason } from '@/lib/api/item.schema';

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

/**
 * 카드를 누르면 저장물 상세로 가는가 — 정리 전 · 정리 중 카드는 가지 않는다(PRD 4-1 정리 상태 목록).
 * [다시 정리]를 보내는 동안은 정리 중으로 보이므로 화면에 보이는 칩으로 판단한다
 */
export function opensDetail(chip: ImportChip | null) {
  return chip !== 'PENDING' && chip !== 'PROCESSING';
}

/** 가져오기 탭을 보는 동안 확인할 카드를 확인하는 간격 (IMPORT-03) */
export const STATUS_POLL_INTERVAL_MS = 5_000;
/** 링크를 저장한 직후의 확인 간격 — 방금 담은 카드의 정리 시작을 빨리 보인다 (서버 파트 확인) */
export const FAST_STATUS_POLL_INTERVAL_MS = 1_000;
/** 저장한 뒤 빠르게 확인하는 시간 */
export const FAST_STATUS_POLL_WINDOW_MS = 10_000;

/** 지금 확인 간격 — 마지막 저장(`lastSavedAt`)에서 10초 안이면 1초, 아니면 5초 */
export function statusPollInterval(lastSavedAt: number | null, now: number) {
  return lastSavedAt !== null && now - lastSavedAt < FAST_STATUS_POLL_WINDOW_MS
    ? FAST_STATUS_POLL_INTERVAL_MS
    : STATUS_POLL_INTERVAL_MS;
}

/** I-5 가 한 번에 받는 ID 수 (1~50) */
export const STATUS_IDS_MAX = 50;

const POLLING_CHIPS: ReadonlySet<ImportCard['chip']> = new Set([
  'PENDING',
  'PROCESSING',
]);

/**
 * 정리 상태를 5초마다 확인할 카드 — 정리 전 · 정리 중 카드와 재분류 중(`reclassifying`)인 카드 (스펙 6절 정리 상태 목록 2번).
 * 재분류 중인 정리 실패 카드는 메모로 자동 분류하는 중이라, 카테고리가 생기면 끝난 카드로 온다. 그 밖의 정리 실패 · 칩 없음은 더 바뀌지 않는다
 */
export function pollingItemIds(cards: readonly ImportCard[]): number[] {
  return cards
    .filter((card) => POLLING_CHIPS.has(card.chip) || card.reclassifying)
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

/** 탭 개수를 상태 확인(I-5)이 준 값으로 바꾼다 — 개수는 첫 쪽에만 있다 (스펙 6절 정리 상태 목록 3번) */
export function withCounts(
  pages: readonly ImportItemsPage[],
  counts: ImportCounts,
): ImportItemsPage[] {
  return pages.map((page, index) => (index === 0 ? { ...page, counts } : page));
}

/** 목록 첫 쪽의 탭 개수. 아직 받지 않았으면 null — 탭은 이름만 보인다 */
export function countsOf(
  pages: readonly ImportItemsPage[],
): ImportCounts | null {
  const [first] = pages;
  return first === undefined ? null : first.counts;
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

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/**
 * 카드의 정리 시작 시점 — `requestedAt` 부터 지금까지 지난 시간 (PRD 4-1 "방금 전", "3분 전").
 * 1시간 · 하루가 넘은 표기("N시간 전", "N일 전")는 시안 · PRD 에 없어 임시로 정했다 — 디자인 확인 필요.
 * 서버와 시계가 어긋나 `requestedAt` 이 미래면 "방금 전"이다
 */
export function formatRequestedAgo(requestedAt: string, now: number): string {
  const elapsed = now - Date.parse(requestedAt);
  if (elapsed < MINUTE_MS) return '방금 전';
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}분 전`;
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}시간 전`;
  return `${Math.floor(elapsed / DAY_MS)}일 전`;
}

/** [다시 정리] 버튼 — `hidden` 없음, `enabled` 누를 수 있음, `disabled` 보이지만 누를 수 없음 */
export type RetryButtonState = 'hidden' | 'enabled' | 'disabled';

export interface FailNotice {
  message: string;
  retry: RetryButtonState;
}

// 일시적 오류 · 원문 접근 제한은 가져오기 화면 시안(IMPORT-04 정리 현황) 문구.
// 하루 한도 초과는 카드 시안이 없어 PRD 4-1 정리 실패 표 문구 — 디자인 확인 필요
const FAIL_MESSAGE: Record<FailReason, string> = {
  TEMPORARY: '일시적인 오류로 정리하지 못했어요.',
  ACCESS_DENIED: '원문에 접근할 수 없어요.',
  DAILY_LIMIT: '오늘의 정리 한도를 초과했어요',
};

/**
 * 정리 실패 카드의 안내와 [다시 정리] 상태 (스펙 6절 정리 상태 목록 4번).
 * [다시 정리]는 원문 접근 제한이 아닐 때 보이고, `retryable` 일 때 누를 수 있다.
 * 정리 실패가 아니면 `null` — 안내 줄이 없다
 */
export function failNotice(card: ImportCard): FailNotice | null {
  if (card.chip !== 'FAILED' || card.failReason === null) return null;
  const message = FAIL_MESSAGE[card.failReason];
  if (card.failReason === 'ACCESS_DENIED') return { message, retry: 'hidden' };
  return { message, retry: card.retryable ? 'enabled' : 'disabled' };
}

interface ReclassifyingRow {
  kind: 'reclassifying';
  message: string;
}

interface FailedRow extends FailNotice {
  kind: 'failed';
}

interface MemoNeededRow {
  kind: 'memoNeeded';
  message: string;
}

/** 카드 아래 줄(시안 Status Row). `reclassifying` 은 로딩 표시와, `failed` 는 [다시 정리]와 함께 그린다 */
export type CardStatusRow = ReclassifyingRow | FailedRow | MemoNeededRow;

// 가져오기 화면 시안(IMPORT-04 정리 현황 · 전체)의 재분류 중 카드 문구
const RECLASSIFYING_MESSAGE = '카테고리 분류 중';

// 링크만 저장된 카드는 시안이 없어 PRD 4-1 '정리가 끝나지 않은 저장물' 문구 — 디자인 확인 필요
// (넣을지, 상세 시안의 "링크만 담아둔 정보예요."와 맞출지)
const MEMO_NEEDED_MESSAGE = '링크만 저장된 자료예요. 메모를 입력해주세요.';

/**
 * 카드 아래 줄에 무엇을 보일지. 재분류 중 → 정리 실패 → 링크만 저장됨 순서다 (스펙 6절 정리 상태 목록 4 · 5번).
 * 재분류 문구가 링크만 안내보다 먼저다. 정리 실패 저장물은 재분류 중이거나 링크만 저장된 것이 아니다.
 * [다시 정리]를 보내는 동안(`retrying`)은 정리 실패 안내 대신 재분류 중처럼 로딩과 "카테고리 분류 중"을 보인다(디자인 답변).
 * 아래 줄이 없으면 `null`
 */
export function cardStatusRow(
  card: ImportCard,
  retrying: boolean,
): CardStatusRow | null {
  if (card.reclassifying || retrying)
    return { kind: 'reclassifying', message: RECLASSIFYING_MESSAGE };
  const notice = failNotice(card);
  if (notice !== null) return { kind: 'failed', ...notice };
  if (card.memoNeeded)
    return { kind: 'memoNeeded', message: MEMO_NEEDED_MESSAGE };
  return null;
}

/** 이만큼 이하로 남으면 남은 횟수를 강조한다 (PRD 4-1 하루 한도 "1~3개 남으면", 시안 '한도 3회 이하') */
export const SAVE_LIMIT_WARNING = 3;

export interface SaveLimitStatus {
  /** 시안 문구 "남은 횟수 N/20" */
  label: string;
  /** 참이면 남은 횟수를 강조한다 — 3개 이하, 다 쓴 때 포함(시안 '한도 3회 이하' · 'Limit') */
  emphasized: boolean;
  /** 참이면 링크 · 메모 입력과 저장 버튼을 끄고 하루 한도 안내를 보인다 (스펙 I-4) */
  exhausted: boolean;
}

/** 오늘 남은 저장 횟수 — I-4 `save` · I-1 `saveLimit` 으로 '남은 횟수'를 그린다 */
export function saveLimitStatus(save: ItemDailyLimit): SaveLimitStatus {
  // 동시에 저장해 used 가 limit 을 넘어도 음수로 보이지 않게 한다
  const remaining = Math.max(save.limit - save.used, 0);
  return {
    label: `남은 횟수 ${remaining}/${save.limit}`,
    emphasized: remaining <= SAVE_LIMIT_WARNING,
    exhausted: remaining === 0,
  };
}

/** 메모 최대 글자 수 (스펙 I-1 `memo`) */
export const MEMO_MAX_LENGTH = 200;

/** 메모 글자 수 — 서버와 같이 앞뒤 공백을 뺀 JS `length` (스펙 컬렉션 S-6 세는 법) */
export function memoLength(memo: string): number {
  return memo.trim().length;
}

/**
 * 메모가 200자를 넘었나 — 입력 칸이 200자에서 막아 직접 입력으로는 넘지 않는다.
 * 화면이 값을 넣어 줄 때(저장 실패 뒤 되살림 등)를 위해 [링크 담기]는 이 기준으로 끈다
 */
export function isMemoTooLong(memo: string): boolean {
  return memoLength(memo) > MEMO_MAX_LENGTH;
}

/**
 * 메모 칸이 200자에 닿았나 — 더 입력되지 않으니 칸 아래에 알린다(시안 PROCESS-02 메모 200자 초과: Error · "200/200").
 * 입력 칸이 막는 기준과 같게 앞뒤 공백까지 센다
 */
export function isMemoAtLimit(memo: string): boolean {
  return memo.length >= MEMO_MAX_LENGTH;
}

/** 링크로 보는 길이 상한 — 스펙 I-1 `ITEM_URL_TOO_LONG` */
export const URL_MAX_LENGTH = 2_048;

/** 링크로 보는 것 — `http://` · `https://` 로 시작하는 주소(대소문자 무관, 서버 `SaveInput` 과 같다). 글이 섞여 있으면 첫 링크만 본다(스펙 I-1) */
const URL_PATTERN = /https?:\/\/\S+/i;

/**
 * 저장하기 전에 링크 칸을 서버와 같은 기준으로 본다(스펙 I-1) — 시안처럼 누르기 전에 칸 아래에 알리려고.
 * 글이 섞여 있어도 링크가 있으면 통과시킨다(서버가 링크만 뽑는다). 비었으면 보지 않는다 — [링크 담기]가 꺼져 있다.
 * 최종 판단은 서버다: 여기를 통과해도 서버가 400 을 주면 그 오류를 보인다.
 */
export function urlInputError(
  url: string,
): Extract<SaveErrorKind, 'invalidUrl' | 'urlTooLong'> | null {
  if (url.trim() === '') return null;
  const match = URL_PATTERN.exec(url);
  if (match === null) return 'invalidUrl';
  return match[0].length > URL_MAX_LENGTH ? 'urlTooLong' : null;
}

/**
 * [링크 담기]를 끌지 — 링크가 비었거나(PRD '빈 입력') 메모가 200자를 넘었거나 하루 한도를 다 썼으면 끈다.
 * 링크 형식은 칸 아래 안내가 보일 때만 끈다 — 화면이 `urlInputError` 결과로 따로 정한다
 */
export function isSaveDisabled(
  url: string,
  memo: string,
  exhausted: boolean,
): boolean {
  return url.trim() === '' || isMemoTooLong(memo) || exhausted;
}
