import { MEMO_MAX_LENGTH } from '@/features/collection/api/update-item-memo.schema';
import type { ViewEntryPath } from '@/features/collection/api/view-item.schema';
import { ApiError, SessionExpiredError } from '@/lib/api/api-error';
import type { ItemCard } from '@/lib/api/collection-item.schema';
import type {
  AttentionGroup,
  AttentionItem,
  AttentionPage,
} from '@/lib/api/get-attention-items.schema';
import type {
  ItemSummary,
  SummaryCategory,
} from '@/lib/api/get-item-summary.schema';
import type { ItemDetail, RetryState } from '@/lib/api/get-item.schema';
import type {
  ItemPage,
  ItemTypeFilter,
  ListCard,
  ListConditions,
  ListCounts,
} from '@/lib/api/get-items.schema';
import type { ItemDailyLimit } from '@/lib/api/import-card.schema';
import {
  formatKoreaDate,
  koreaCalendarDaysBetween,
  startOfNextKoreaDay,
  toKoreaDay,
} from '@/lib/korea-date';
import {
  attentionGroupCount,
  type ItemListData,
} from '@/lib/query/collection-cache';
import { LIMIT_RESET_DELAY_MS } from '@/lib/query/item-queries';
import { type CollectionItemSource, ROUTES } from '@/lib/routes';
import { isSafeUrl } from '@/lib/safe-url';

/**
 * 캐시에 보이는 이 저장물의 북마크 상태. 상세를 먼저 믿고, 없으면 최근 저장한 정보 · 목록 카드에서 찾는다.
 * 어디에도 없으면 null
 */
export function findBookmarked(
  itemId: number,
  detail: ItemDetail | undefined,
  summary: ItemSummary | undefined,
  lists: ItemListData[],
) {
  if (detail !== undefined) return detail.bookmarked;
  const cards = [
    ...(summary === undefined ? [] : summary.recent),
    ...lists.flatMap((data) => data.pages.flatMap((page) => page.items)),
  ];
  const card = cards.find((item) => item.itemId === itemId);
  return card === undefined ? null : card.bookmarked;
}

/**
 * 북마크를 `next` 로 바꿀 때 북마크 개수가 움직일 양. 캐시가 이미 그 상태면 0 —
 * 되돌릴 때도 같은 값을 써서, 연달아 누른 뒤 되돌려도 개수가 두 번 움직이지 않는다
 */
export function bookmarkCountDelta(current: boolean | null, next: boolean) {
  if (current === next) return 0;
  return next ? 1 : -1;
}

export function shiftSummaryBookmarkCount(
  summary: ItemSummary,
  delta: number,
): ItemSummary {
  return {
    ...summary,
    bookmarked: { count: summary.bookmarked.count + delta },
  };
}

// ── 북마크 연달아 누르기 ──────────────────────────────
// 요청 줄은 따로 들지 않고 뮤테이션 캐시에서 읽는다 (C-27). 여기는 읽은 목록으로 할 일만 정한다

/** 누를 때 남기는 기록 — 그 요청의 `onMutate` context */
export interface BookmarkPress {
  /** 결과를 기다리는 요청 없이 누른 요청 — 줄의 첫 요청 */
  first: boolean;
  /** 누르기 직전 캐시의 북마크 상태. 캐시 어디에도 없던 저장물이면 null */
  before: boolean | null;
}

/** 같은 저장물의 북마크 요청 하나. 뮤테이션 캐시에서 누른 순서대로 읽는다 */
export interface BookmarkRequest {
  /** 보낸 값 — 켜기 true · 끄기 false */
  bookmarked: boolean;
  status: 'pending' | 'success' | 'error';
  /** 누를 때 남긴 기록. `onMutate` 가 아직 끝나지 않았으면 null */
  press: BookmarkPress | null;
}

/**
 * 캐시에 할 일. 줄이 비는 때(마지막 결과)만 `none` 이 아니다.
 * `settle` — 최종 상태가 정해졌다. 북마크 목록은 이때 한 번만 정리한다(꺼짐이면 빼고, 켜짐이면 다시 받는다).
 * 앞 결과마다 정리하면 뒤 요청이 아직 안 끝나 캐시와 서버가 다른 때에 목록을 고치게 된다.
 * `revert` 가 true 면 마지막 요청이 실패한 것이라, 정리 전에 카드 값 · 개수를 `bookmarked` 로 되돌린다
 */
export type BookmarkAction =
  | { type: 'none' }
  | { type: 'settle'; bookmarked: boolean; revert: boolean }
  | { type: 'refetch' };

/** 지금 누른 요청이 줄의 첫 요청인가 — 누른 요청 자신은 이미 pending 으로 들어 있다 */
export function isFirstBookmarkPress(requests: BookmarkRequest[]) {
  return requests.filter((request) => request.status === 'pending').length <= 1;
}

/**
 * 결과를 받은 요청에 대해 캐시에 할 일을 정한다.
 * 같은 저장물의 요청은 앞 응답을 받은 뒤 보내므로(`scope`), 결과를 받은 요청 앞은 모두 끝났다.
 * 뮤테이션 캐시는 콜백을 다 돌린 뒤에 상태를 바꾸므로, 결과를 받은 요청 자신은 아직 pending 이다 —
 * 그래서 목록에서 맨 앞 pending 이 결과를 받은 요청이다 (C-44)
 *
 * 실패해도 뒤 요청이 남아 있으면 되돌리지 않는다 — 그 결과가 최종 상태다.
 * 마지막 요청이 실패하면 서버가 마지막으로 확인해 준 상태로 되돌린다. 다시 받기로 맞추지 않는 것은
 * 오프라인이면 그것도 실패해 화면이 틀린 채 남아서다. 되돌릴 값을 모를 때만 다시 받는다
 */
export function nextBookmarkAction(
  requests: BookmarkRequest[],
  succeeded: boolean,
): BookmarkAction {
  const index = requests.findIndex((request) => request.status === 'pending');
  const current = requests.at(index);
  if (index === -1 || current === undefined) return { type: 'refetch' };

  const later = requests.slice(index + 1);
  if (later.some((request) => request.status === 'pending')) {
    return { type: 'none' };
  }
  if (succeeded) {
    return { type: 'settle', bookmarked: current.bookmarked, revert: false };
  }

  const confirmed = confirmedBefore(requests.slice(0, index + 1));
  if (confirmed === null) return { type: 'refetch' };
  return { type: 'settle', bookmarked: confirmed, revert: true };
}

/**
 * 마지막 요청 앞에서 서버가 마지막으로 확인해 준 북마크 상태.
 * 앞 요청의 성공 값을 거슬러 찾고, 없으면 줄의 첫 요청을 누르기 직전 값. 모르면 null
 */
function confirmedBefore(requests: BookmarkRequest[]) {
  const latestFirst = [...requests].reverse();
  for (const [offset, request] of latestFirst.entries()) {
    if (offset > 0 && request.status === 'success') return request.bookmarked;
    if (request.press === null) return null;
    if (request.press.first) return request.press.before;
  }
  return null;
}

// ── 컬렉션 탭 (대시보드) ──────────────────────────────

/** 대시보드의 개수 표기 — 세 자리마다 쉼표 (INSIGHT-03) */
export function formatCount(count: number) {
  return count.toLocaleString('ko-KR');
}

/** 진열대에서 늘 맨 뒤에 두고 PICK 을 붙이지 않는 카테고리 */
const LAST_CATEGORY_CODE = 'ETC';

/** 카테고리 진열대의 한 칸 */
export interface ShelfCategory extends SummaryCategory {
  isPick: boolean;
}

/**
 * 카테고리 진열대에 보일 카테고리와 순서 (INSIGHT-03).
 * 많이 담은 순서다. 개수가 같으면 받은 순서(S-1 은 카테고리 고정 순서로 준다)를 지키고, 기타는 개수와 상관없이 맨 뒤다.
 * 0개인 카테고리는 뺀다. PICK 은 2개 이상 보일 때 맨 앞 하나에만 붙는다 — 기타는 맨 뒤라 그때 맨 앞에 오지 않는다
 */
export function shelfCategories(
  categories: SummaryCategory[],
): ShelfCategory[] {
  const visible = categories
    .filter((category) => category.count > 0)
    .sort(compareShelfOrder);
  return visible.map((category, index) => ({
    ...category,
    isPick: index === 0 && visible.length > 1,
  }));
}

/** 많이 담은 순서, 기타는 맨 뒤. 개수가 같으면 0 이라 받은 순서가 남는다 */
function compareShelfOrder(a: SummaryCategory, b: SummaryCategory) {
  const lastDiff =
    Number(a.code === LAST_CATEGORY_CODE) -
    Number(b.code === LAST_CATEGORY_CODE);
  return lastDiff === 0 ? b.count - a.count : lastDiff;
}

/**
 * "카테고리 선택" 시트에 보일 카테고리 — 저장물이 있는 것만 진열대와 같은 순서로 (INSIGHT-04).
 * 지금 보는 카테고리는 0개가 돼도 남긴다. 다른 카테고리를 고른 뒤에 숨는다 (PRD 4-3 화면 상태)
 */
export function pickableCategories(
  categories: SummaryCategory[],
  selectedCode: string | null,
) {
  return categories
    .filter(({ code, count }) => count > 0 || code === selectedCode)
    .sort(compareShelfOrder);
}

/** 인사이트 문장 옆 그림 자리 수 (INSIGHT-07) */
const INSIGHT_ART_COUNT = 3;

/**
 * 인사이트 문장 옆 그림 3장. null 은 그 카테고리의 대체 이미지 자리다 (INSIGHT-07).
 * 쓸 수 있는 썸네일이 하나도 없으면 빈 배열 — 빨간 폴더 그림을 보여 준다
 */
export function insightArt(thumbnailUrls: string[]): (string | null)[] {
  const usable = thumbnailUrls.filter(isSafeUrl).slice(0, INSIGHT_ART_COUNT);
  if (usable.length === 0) return [];
  return Array.from(
    { length: INSIGHT_ART_COUNT },
    (_, position) => usable.at(position) ?? null,
  );
}

// ── 대시보드 다시 받기 ────────────────────────────────

/** 정리 결과를 확인하는 간격 (INSIGHT-01) */
const SUMMARY_POLL_INTERVAL_MS = 5_000;

/**
 * 현황(S-1)을 다시 받을 간격. 정리 · 분류 중인 저장물이 있을 때만 확인한다 (INSIGHT-01).
 * 목록에 정리 중 카드가 있으면 정리 중인 개수가 0이어도 확인한다 — 30분 뒤 자동으로 다시 정리하기를 기다리는 것은
 * 카드는 "정리 중"인데 개수에서는 빠져(spec be/api-collection.md 7절 '정리 중인 개수'), 다시 시작해 끝나는 것을 놓친다.
 * 외부 AI 전송 동의를 철회한 동안에는 정리가 멈춰 개수가 줄지 않으므로 확인하지 않는다 (COMMON-03)
 */
export function summaryPollInterval(
  summary: ItemSummary | undefined,
  consentWithdrawn: boolean,
  hasOrganizingCard = false,
): number | false {
  const isOrganizing =
    hasOrganizingCard || (summary !== undefined && summary.inProgressCount > 0);
  return isOrganizing && !consentWithdrawn ? SUMMARY_POLL_INTERVAL_MS : false;
}

/**
 * 오늘은 다시 정리할 수 없다고 받은 것을 다시 받을 때까지 남은 시간(ms) — 받은 날이 지나 하루 한도를 새로 센 뒤다 (PRD 4-1).
 * 지금이 아니라 받은 때로 센다 — 자정을 막 넘겨 다시 그려도 다음 날 자정으로 밀리지 않게
 */
export function msUntilNextDay(receivedAt: number, now: number) {
  const nextDay = startOfNextKoreaDay(new Date(receivedAt));
  return Math.max(nextDay - now, 0) + LIMIT_RESET_DELAY_MS;
}

interface RetryPollConditions {
  /** 현황을 5초마다 확인하는 중인가 */
  isSummaryPolled: boolean;
  /** 이 화면에서 누른 다시 정리가 끝나기를 기다리는가 */
  isWatching: boolean;
  /** 목록을 받은 때 (ms) */
  receivedAt: number;
  now: number;
}

/**
 * "정리하지 못했어요" 목록을 직접 다시 받을 간격. 정리가 끝난 것은 보통 현황의 개수가 바뀌어 안다(`useSyncOrganizedItems`).
 * - 현황을 확인하지 않는데(정리 중인 것이 0개이거나 받지 못했다) 기다리는 것이 남아 있으면 목록이 뒤처진 것이다 —
 *   바뀔 개수가 없어 "정리 중"에 멈추지 않게 그동안만 목록을 직접 본다 (PRD 4-1)
 * - 오늘은 다시 정리할 수 없는 것이 있으면 자정에 한 번 받는다 — 횟수가 새로 채워졌는데 버튼이 숨은 채 남지 않게 (PRD 4-1 하루 한도)
 */
export function retryPollInterval(
  data: AttentionPages,
  { isSummaryPolled, isWatching, receivedAt, now }: RetryPollConditions,
): number | false {
  const has = (...states: RetryState[]) =>
    attentionItems(data).some(({ retry }) => states.includes(retry));
  if (isWatching || has('IN_PROGRESS'))
    return isSummaryPolled ? false : SUMMARY_POLL_INTERVAL_MS;
  return has('WAIT_NEXT_DAY', 'LIMIT_REACHED')
    ? msUntilNextDay(receivedAt, now)
    : false;
}

/**
 * 새로 받은 현황에서 정리 결과가 달라졌나 — 정리 중인 개수 · 확인이 필요한 개수 · 카테고리별 개수가 바뀌었으면 참.
 * 인사이트 · 목록 · 확인이 필요한 정보는 이때만 다시 받는다 (spec S-15). 앞서 받은 현황이 없으면 견줄 것이 없어 거짓이다
 */
export function hasOrganizingChange(
  before: ItemSummary | undefined,
  after: ItemSummary,
) {
  if (before === undefined) return false;
  if (
    before.inProgressCount !== after.inProgressCount ||
    before.attentionCount !== after.attentionCount
  )
    return true;
  const countsBefore = new Map(
    before.categories.map(({ code, count }) => [code, count]),
  );
  return after.categories.some(
    ({ code, count }) => (countsBefore.get(code) ?? 0) !== count,
  );
}

/** 최근 담아둔 정보 진열 칸 수. 모양과 자리는 고정이다 (INSIGHT-03) */
export const SHELF_SLOT_COUNT = 4;

/**
 * 대체 그래픽의 + 버튼.
 * `none` + 없음 · `button` + 를 얹고 담기 메뉴를 여는 버튼 ·
 * `pointerOnly` 같은 버튼이지만 화면 낭독기와 Tab 순서에서는 뺀다 — 같은 이름 버튼이 여러 번 들리지 않게
 */
export type ShelfAddButton = 'none' | 'button' | 'pointerOnly';

/** 진열 칸 하나 — 저장물이거나, 남는 칸의 대체 그래픽 */
export type ShelfSlot =
  | { kind: 'item'; item: ItemCard }
  | { kind: 'filler'; position: number; addButton: ShelfAddButton };

/**
 * 최근 저장순 저장물로 진열 칸 4개를 채운다. 모자라는 칸은 대체 그래픽이다.
 * 대체 그래픽은 개수에 세지 않고 상세로 가지 않는다 (PRD 4-3 최근 저장한 정보 진열).
 * + 는 저장물이 0개면 모든 칸에, 1개 이상이면 다음에 채워질 빈 칸 하나에만 붙는다 (디자인 답변 12/8).
 * 화면 낭독기 · Tab 으로 닿는 + 버튼은 다음에 채워질 칸 하나뿐이다 — 0개일 때 나머지 + 칸은 `pointerOnly`
 */
export function fillShelfSlots(recent: ItemCard[]): ShelfSlot[] {
  return Array.from({ length: SHELF_SLOT_COUNT }, (_, position) => {
    const item = recent.at(position);
    return item === undefined
      ? {
          kind: 'filler',
          position,
          addButton: shelfAddButton(position, recent.length),
        }
      : { kind: 'item', item };
  });
}

function shelfAddButton(position: number, itemCount: number): ShelfAddButton {
  if (position === itemCount) return 'button';
  return itemCount === 0 ? 'pointerOnly' : 'none';
}

/**
 * 미확인 카드 폴더에 넣을 썸네일 (PRD INSIGHT-03 미확인 썸네일).
 * 서버가 썸네일이 있는 미확인 저장물 중 가장 최근 1개를 미확인 전체에서 골라 준다(S-1 `thumbnailUrl`).
 * 없거나 안전하지 않은 주소면 null — 빈 폴더(NOT CHECKOUT)를 그린다.
 */
export function unconfirmedThumbnail(thumbnailUrl: string | null) {
  return thumbnailUrl !== null && isSafeUrl(thumbnailUrl) ? thumbnailUrl : null;
}

/** 진열 칸 저장물의 제목 줄. `isPlaceholder` 면 저장물 값이 아닌 기본 문구라 흐리게 보인다 */
export interface ShelfItemTitle {
  text: string;
  isPlaceholder: boolean;
}

/**
 * 진열 칸 저장물의 제목 줄 (시안 "Collection Case별 Card").
 * A · B 는 제목, C 는 메모를 따옴표로 감싼다. 메모 없는 C 는 "{플랫폼}에서 담은 링크" 기본 문구다(디자인 답변).
 * 보여 줄 값이 없으면(제목 없는 A · B, 플랫폼 이름도 없는 C) null
 */
export function shelfItemTitle(item: ItemCard): ShelfItemTitle | null {
  if (item.cardType !== 'C') {
    return item.title === null
      ? null
      : { text: item.title, isPlaceholder: false };
  }
  if (item.memo !== null) {
    return { text: `“${item.memo}”`, isPlaceholder: false };
  }
  return item.platformName === null
    ? null
    : { text: `${item.platformName}에서 담은 링크`, isPlaceholder: true };
}

/**
 * 썸네일을 칸에 넣는 방법 (시안 "Collection Case별 Card" A / Blur · A / Crop, 디자인 답변).
 * `blur` — 가로형: 같은 이미지를 흐리게 깔고 원본 비율 그대로 가운데.
 * `crop` — 정사각형 · 세로형: 가운데를 기준으로 잘라 채운다.
 */
export type ThumbnailFit = 'blur' | 'crop';

export function thumbnailFit(width: number, height: number): ThumbnailFit {
  return width > height ? 'blur' : 'crop';
}

const RECENT_DAYS = 7;

/**
 * 저장 시점 (PRD 4-3 저장물 카드 유형). 한국 자정 기준(결정 기록 0017)으로 7일까지는 며칠 전인지, 그 뒤는 날짜다.
 * 해가 다르면 두 자리 해를 앞에 붙인다
 */
export function savedAgoLabel(savedAt: string, now: Date) {
  const days = koreaCalendarDaysBetween(savedAt, now);
  if (days <= 0) return '오늘 저장';
  if (days <= RECENT_DAYS) return `${days}일 전 저장`;

  // `2026.11.30` 에서 앞의 `20` 또는 `2026.` 을 뗀다
  const isSameYear = toKoreaDay(savedAt).year === toKoreaDay(now).year;
  return `${formatKoreaDate(savedAt).slice(isSameYear ? 5 : 2)} 저장`;
}

// ── 목록에서 보는 것 ─────────────────────────────────────────

/** 새 목록 두 가지 — 전체(카테고리를 고른 것 포함)와 북마크 (INSIGHT-04) */
export type ListKind = 'ALL' | 'BOOKMARKED';

/**
 * 목록에서 고른 것. 주소에 담는다 — 상세에 다녀와도 남고, 대시보드에서 새로 들어오면 처음부터다
 * ("미확인만 보기"는 목록에 들어오면 꺼져 있다, INSIGHT-02)
 */
export interface ListView {
  /** 전체면 null */
  categoryCode: string | null;
  /** 탭을 고르지 않았으면 null — `firstItemType` 이 먼저 열 탭을 정한다 */
  itemType: ItemTypeFilter | null;
  isUnconfirmedOnly: boolean;
}

const LIST_PATH: Record<ListKind, string> = {
  ALL: ROUTES.collectionAll,
  BOOKMARKED: ROUTES.collectionBookmarked,
};

/** 주소의 쿼리에서 고른 것을 읽는다. 모르는 값은 고르지 않은 것으로 본다 */
export function toListView(params: Pick<URLSearchParams, 'get'>): ListView {
  const itemType = params.get('type');
  return {
    categoryCode: params.get('category'),
    itemType: itemType === 'LINK' || itemType === 'IMAGE' ? itemType : null,
    isUnconfirmedOnly: params.get('unconfirmed') === 'true',
  };
}

/** 고른 것을 담은 목록 주소 — `toListView` 가 다시 읽는다 */
export function listViewHref(
  kind: ListKind,
  { categoryCode, itemType, isUnconfirmedOnly }: ListView,
) {
  const params = new URLSearchParams();
  if (categoryCode !== null) params.set('category', categoryCode);
  if (itemType !== null) params.set('type', itemType);
  if (isUnconfirmedOnly) params.set('unconfirmed', 'true');
  // 개수(`size`)는 iOS 17 부터 있어, 앱의 iOS 16.4 웹뷰에서도 되게 글자로 본다
  const query = params.toString();
  return query === '' ? LIST_PATH[kind] : `${LIST_PATH[kind]}?${query}`;
}

/** 탭을 고르지 않았을 때 먼저 열 탭 — 링크다. 지금 보는 목록에 이미지만 있으면 이미지다 (INSIGHT-04) */
export function firstItemType(counts: ListCounts | null): ItemTypeFilter {
  return counts !== null && counts.link === 0 && counts.image > 0
    ? 'IMAGE'
    : 'LINK';
}

/** 고른 카테고리와 탭으로 거르는 조건. 북마크 목록은 둘 다 없다 */
export function toListConditions(
  categoryCode: string | null,
  itemType: ItemTypeFilter | null,
): ListConditions {
  return {
    ...(categoryCode === null ? {} : { category: categoryCode }),
    ...(itemType === null ? {} : { itemType }),
  };
}

/** 목록 카드가 상세에 넘기는 들어온 곳 */
export function listItemSource(
  kind: ListKind,
  conditions: ListConditions,
): CollectionItemSource {
  if (kind === 'BOOKMARKED') return 'bookmarked';
  return conditions.category === undefined ? 'all' : 'category';
}

/** 목록 제목 — 전체 · 카테고리 이름 · 북마크. 이름은 현황(S-1)에서 찾고, 아직 모르면 비운다 */
export function listTitle(
  kind: ListKind,
  categoryCode: string | null,
  categories: SummaryCategory[],
) {
  if (kind === 'BOOKMARKED') return '북마크';
  if (categoryCode === null) return '전체';
  const category = categories.find(({ code }) => code === categoryCode);
  return category === undefined ? '' : category.name;
}

/**
 * 동의를 철회한 동안 "정리가 멈췄어요" 안내를 둘 목록인가 (COMMON-03, 시안 6641:26872). 멈춘 것이 하나라도 있을 때만 둔다.
 * 전체 목록은 다른 탭에만 있어도 두므로 현황의 정리 중인 개수(`inProgressCount`)로 보고, 북마크 목록은 그 안에 있을 때만 둔다.
 * 카테고리 목록에는 정리 중인 카드가 없다
 */
export function hasStoppedNotice(
  kind: ListKind,
  categoryCode: string | null,
  inProgressCount: number,
  hasOrganizingCard: boolean,
) {
  if (categoryCode !== null) return false;
  return hasOrganizingCard || (kind === 'ALL' && inProgressCount > 0);
}

/** 목록 위에 보일 개수 — 첫 쪽에만 온다. 아직 받지 않았으면 null */
export function listTotals(pages: ItemPage[]) {
  const [first] = pages;
  return first === undefined || first.count === null || first.counts === null
    ? null
    : { count: first.count, counts: first.counts };
}

/** 받아 둔 카드가 하나라도 있나 */
export function hasListCard(data: ItemListData | undefined) {
  return data !== undefined && data.pages.some(({ items }) => items.length > 0);
}

/** 받아 둔 카드 가운데 정리 중인 것이 있나 */
export function hasOrganizingCard(data: ItemListData | undefined) {
  return (
    data !== undefined &&
    data.pages.some(({ items }) => items.some(isOrganizing))
  );
}

/**
 * 받아 둔 것 없이 실패한 조회인가 — 실패 화면을 보일 때다. 받아 둔 것이 있으면 다시 받다 실패해도 그대로 보여 준다.
 * 로그인이 끝난 실패는 API 클라이언트가 로그인 화면으로 옮기는 중이라 그리지 않는다
 */
export function isLoadFailure({
  data,
  error,
}: {
  data: unknown;
  error: Error | null;
}) {
  return (
    data === undefined &&
    error !== null &&
    !(error instanceof SessionExpiredError)
  );
}

// ── 목록 카드 ────────────────────────────────────────────────

/** 목록 카드의 정리 상태. `READY` 만 상세로 간다 */
export type ListCardStatus = 'READY' | 'ORGANIZING' | 'STOPPED';

/**
 * 정리 전 · 정리 중은 모두 "정리 중"으로 보인다 (IMPORT-04). 외부 AI 전송 동의를 철회한 동안에는 정리가 멈춘 것이다 (COMMON-03).
 * 메모로 분류 중 · 다시 정리 중은 이미 볼 수 있는 저장물이라 보통 카드다
 */
export function listCardStatus(
  item: Pick<ListCard, 'processStatus'>,
  isConsentWithdrawn: boolean,
): ListCardStatus {
  if (!isOrganizing(item)) return 'READY';
  return isConsentWithdrawn ? 'STOPPED' : 'ORGANIZING';
}

/**
 * 목록 카드의 제목 줄 (PRD 4-3 저장물 카드 유형). A · B 는 제목, C 는 메모다.
 * 메모가 없으면 "{플랫폼 이름}에서 담은 링크", 플랫폼 이름도 없으면 원문 주소다
 */
export function listCardTitle(
  item: Pick<
    ListCard,
    'cardType' | 'title' | 'memo' | 'platformName' | 'originalUrl'
  >,
) {
  if (item.cardType !== 'C' && item.title !== null) return item.title;
  if (hasMemo(item)) return item.memo;
  const platformName = (item.platformName ?? '').trim();
  return platformName === ''
    ? item.originalUrl
    : `${platformName}에서 담은 링크`;
}

/** 빈칸뿐인 메모는 없는 것으로 본다 */
export function hasMemo<T extends Pick<ListCard, 'memo'>>(
  item: T,
): item is T & { memo: string } {
  return item.memo !== null && item.memo.trim() !== '';
}

// ── 확인이 필요한 정보 ─────────────────────────────────────────

/** 확인이 필요한 정보 카드의 [다시 정리하기] */
export type AttentionRetryButton = 'hidden' | 'enabled' | 'loading';

/**
 * 하루 한도로 실패한 날(`WAIT_NEXT_DAY`)과 오늘 다시 정리 횟수를 다 쓴 뒤에는 버튼을 숨긴다 (PRD 4-1 하루 한도).
 * 목록은 받은 때의 값이라, 다른 카드에서 마지막 횟수를 쓴 것은 한도(I-4)로 가른다
 */
export function attentionRetryButton(
  retry: RetryState,
  isRetryLimitUsedUp: boolean,
): AttentionRetryButton {
  if (retry === 'IN_PROGRESS') return 'loading';
  return retry === 'AVAILABLE' && !isRetryLimitUsedUp ? 'enabled' : 'hidden';
}

/** [다시 정리하기] · [전체 다시 정리] 요청이 실패했을 때 — 상세와 "확인이 필요한 정보"가 같다 (디자인 답변 12/29, #368) */
export const RETRY_FAILED_TOAST = {
  message: '잠시 후 다시 시도해 주세요.',
  status: 'negative',
  undo: null,
} as const satisfies DetailToast;

/** 없는 저장물(404) · 이미 정리 중(409) · 한도 소진(429) — 다시 받은 화면이 바뀌어 결과를 알 수 있다 */
const RETRY_REFUSED_STATUSES = new Set([404, 409, 429]);

/**
 * 다시 정리 요청의 실패를 토스트로 알릴까 — 연결이 끊겼거나 서버 오류면 화면이 누르기 전과 같아 알려야 안다 (PRD 4-3 예외).
 * 동의로 막힌 실패(403)는 부르는 쪽이 먼저 갈라 안내 창을 띄운다
 */
export function shouldNotifyRetryFailure(error: unknown) {
  return !(
    error instanceof ApiError &&
    error.status !== null &&
    RETRY_REFUSED_STATUSES.has(error.status)
  );
}

/** 제목이 없으면 원문 주소다 — 플랫폼 이름은 위 줄에 따로 있다 (시안 5804:26980) */
export function attentionTitle(card: Pick<ListCard, 'title' | 'originalUrl'>) {
  return card.title ?? card.originalUrl;
}

/** 안내 창에 적는 까닭. 제목은 안내 아이콘 버튼의 이름이기도 하다 (PRD 4-1) */
export const ATTENTION_REASON = {
  RETRY: {
    title: '왜 정리하지 못했나요?',
    description:
      '일시적인 오류로 링크 내용을 읽지 못했어요. 다시 정리하면 내용을 요약하고 알맞은 카테고리에 넣어 드릴게요. (하루 최대 5회)',
  },
  MEMO: {
    title: '왜 메모가 필요한가요?',
    description:
      '로그인이 필요하거나 공개되지 않은 링크처럼, 내용을 읽을 수 없는 링크예요. 어떤 내용인지 한 줄만 적어 두면 채팅에서 그 메모로 찾아 드릴게요.',
  },
} as const satisfies Record<
  AttentionGroup,
  { title: string; description: string }
>;

/** 묶음 하나에서 이어 받은 쪽들 — 캐시에 든 모양 그대로 */
export interface AttentionPages {
  pages: AttentionPage[];
}

/** 이어 받은 쪽을 한 목록으로 잇는다 */
export function attentionItems({ pages }: AttentionPages) {
  return pages.flatMap(({ items }) => items);
}

/** 목록에서 빠진 카드가 접히는 단위 — 한 장씩(card), 묶음이 비면 제목까지 묶음째(group) (시안 모션 6889:12970) */
export type FoldUnit = 'card' | 'group';

/** 목록에서 빠졌지만 접히는 동안 남겨 두는 카드 */
export interface LeavingCard {
  item: AttentionItem;
  /** 빠지기 전 바로 앞에 있던 저장물 — 이 뒤에 그대로 둔다. 맨 앞이었으면 null */
  afterId: number | null;
  unit: FoldUnit;
}

/** 화면에 그릴 카드 한 장 */
export interface ShownCard {
  item: AttentionItem;
  /** 빠졌으면 접히는 단위, 목록에 있으면 null */
  leaving: FoldUnit | null;
}

/** 받은 목록에, 접히는 중인 카드를 빠지기 전 자리에 끼운다 */
export function withLeavingCards(
  items: AttentionItem[],
  leaving: LeavingCard[],
): ShownCard[] {
  const shown: ShownCard[] = items.map((item) => ({ item, leaving: null }));
  for (const { item, afterId, unit } of leaving) {
    const before = shown.findIndex((card) => card.item.card.itemId === afterId);
    shown.splice(before + 1, 0, { item, leaving: unit });
  }
  return shown;
}

/** 목록을 새로 받았을 때 접을 카드 — 이미 접던 것은 이어 가고, 새로 빠진 것은 `unit` 으로 접는다. 다시 들어온 것은 접지 않는다 */
export function nextLeavingCards(
  shown: ShownCard[],
  items: AttentionItem[],
  unit: FoldUnit,
): LeavingCard[] {
  const listed = new Set(items.map(({ card }) => card.itemId));
  return shown
    .map(({ item, leaving }, index) => ({
      item,
      afterId: index === 0 ? null : shown[index - 1].item.card.itemId,
      unit: leaving ?? unit,
    }))
    .filter(({ item }) => !listed.has(item.card.itemId));
}

/** 받아들여진 다시 정리 요청 하나 — 모두 끝나 결과를 알릴 때까지 쥔다 */
export interface RetryJob {
  /** 아직 목록에 있는 것 */
  itemIds: number[];
  /** [전체 다시 정리]인가 */
  isAll: boolean;
  /** [전체 다시 정리]가 받은 것 가운데 아직 이어 받지 않아 어느 것인지 모르는 개수 */
  unseenCount: number;
  /** 정리가 끝나 목록에서 빠진 개수 */
  doneCount: number;
}

/**
 * 목록의 새 응답으로 지켜보던 요청을 옮긴다 — 앞서 보이던 것이 이번 응답에서 빠졌으면 정리된 것이다.
 * 이번 응답 전에 이미 빠져 있던 것은 상세에서 지웠거나 메모 · 카테고리를 넣은 것이라 결과로 세지 않는다
 */
export function advanceRetryJobs(
  jobs: RetryJob[],
  before: AttentionPages,
  after: AttentionPages,
): RetryJob[] {
  const idsOf = (data: AttentionPages) =>
    new Set(attentionItems(data).map(({ card }) => card.itemId));
  const listedBefore = idsOf(before);
  const listed = idsOf(after);
  const countDone = (itemIds: number[]) =>
    itemIds.filter((itemId) => listedBefore.has(itemId) && !listed.has(itemId))
      .length;
  // 이어 받지 않은 것은 어느 것이 빠졌는지 몰라, 묶음 개수가 그보다 더 줄어든 만큼으로 센다
  const unseenDrop = Math.max(
    0,
    attentionGroupCount(before, 'RETRY') -
      attentionGroupCount(after, 'RETRY') -
      countDone(jobs.flatMap(({ itemIds }) => itemIds)),
  );
  return jobs.map((job) => {
    const unseenDone = Math.min(job.unseenCount, unseenDrop);
    return {
      ...job,
      itemIds: job.itemIds.filter((itemId) => listed.has(itemId)),
      unseenCount: job.unseenCount - unseenDone,
      doneCount: job.doneCount + countDone(job.itemIds) + unseenDone,
    };
  });
}

/**
 * 이 요청으로 정리 중인 것이 남지 않았나. 정리 중인 것도 목록에 남아 있어(S-13) 마지막 쪽까지 받았으면 목록만 본다.
 * 다음 쪽이 남았으면 현황의 정리 중인 개수로 본다 — 회원 전체를 세어, 이 화면과 상관없는 정보도 기다린다
 */
export function isRetryJobSettled(
  { itemIds, unseenCount }: RetryJob,
  data: AttentionPages,
  inProgressCount: number,
) {
  const lastPage = data.pages.at(-1);
  const isAllLoaded = lastPage !== undefined && lastPage.nextCursor === null;
  // 이어 받지 않던 것이 그사이 목록에 들어왔으면 어느 것인지 몰라, 정리 중인 카드를 모두 본다
  const isRunning = attentionItems(data).some(
    ({ card, retry }) =>
      retry === 'IN_PROGRESS' &&
      (unseenCount > 0 || itemIds.includes(card.itemId)),
  );
  return (
    !isRunning && (unseenCount === 0 || isAllLoaded || inProgressCount === 0)
  );
}

/** 다시 정리한 결과의 개수 */
export interface RetryOutcome {
  done: number;
  failed: number;
  /** [전체 다시 정리]가 들어 있나 — 하나만 정리됐어도 개수로 알린다 */
  isAll: boolean;
}

/** 끝난 요청들의 결과를 더한다 — 목록에 남아 있는 것은 다시 실패한 것이다 */
export function retryOutcome(jobs: RetryJob[]): RetryOutcome {
  return jobs.reduce<RetryOutcome>(
    ({ done, failed, isAll }, job) => ({
      done: done + job.doneCount,
      failed: failed + job.itemIds.length + job.unseenCount,
      isAll: isAll || job.isAll,
    }),
    { done: 0, failed: 0, isAll: false },
  );
}

/** 다시 정리한 결과의 문구 (PRD 4-1) */
function retryOutcomeMessage({ done, failed, isAll }: RetryOutcome) {
  if (done === 0) return '정보를 정리하지 못했어요.';
  if (failed > 0)
    return `${formatCount(done)}개를 정리했어요. ${formatCount(failed)}개는 정리하지 못했어요.`;
  return done === 1 && !isAll
    ? '정보를 정리했어요.'
    : `정보 ${formatCount(done)}개를 정리했어요.`;
}

/** 다시 정리한 결과 토스트 — 하나라도 정리됐으면 긍정이다 (PRD 4-1) */
export function retryOutcomeToast(outcome: RetryOutcome): DetailToast {
  return {
    message: retryOutcomeMessage(outcome),
    status: outcome.done === 0 ? 'negative' : 'positive',
    undo: null,
  };
}

// ── 상세 정리 상태 안내 ───────────────────────────────────────

/** 정리가 아직 끝나지 않았다 — 정리 전 · 정리 중 (spec S-3 `processStatus`) */
export function isOrganizing(item: Pick<ItemDetail, 'processStatus'>) {
  return (
    item.processStatus === 'PENDING' || item.processStatus === 'PROCESSING'
  );
}

/**
 * 상세 제목 아래의 정리 상태 안내 (시안 5804:27748 · PRD 4-1 화면 상태). 한 번에 하나만 보인다.
 * `CLASSIFYING` 메모로 분류 중 · `RETRYING` 다시 정리 중 · `RETRYABLE` 다시 정리 가능 ·
 * `RETRY_TOMORROW` 오늘은 불가 · `MEMO_NEEDED` 내용을 읽지 못했고 메모가 없음
 */
export type DetailStatus =
  'CLASSIFYING' | 'RETRYING' | 'RETRYABLE' | 'RETRY_TOMORROW' | 'MEMO_NEEDED';

/** 정리 실패의 안내. 원인과 상관없이 다시 정리할 수 있는지로만 가른다 (PRD 4-1 정리 실패) */
const FAILED_STATUS: Record<RetryState, DetailStatus | null> = {
  IN_PROGRESS: 'RETRYING',
  AVAILABLE: 'RETRYABLE',
  WAIT_NEXT_DAY: 'RETRY_TOMORROW',
  LIMIT_REACHED: 'RETRY_TOMORROW',
  // 원문 접근 제한 — 서버가 링크만 저장된 자료로 바꾸기 전에는 정리 실패로 온다. 아래 읽지 못한 링크와 같이 본다
  HIDDEN: null,
};

/** 보여 줄 안내가 없으면(정리가 잘 끝났거나, 읽지 못했어도 메모가 있음) null */
export function detailStatus(
  item: Pick<
    ItemDetail,
    | 'processStatus'
    | 'reclassify'
    | 'retry'
    | 'linkOnly'
    | 'contentUnreadable'
    | 'memo'
  >,
): DetailStatus | null {
  if (item.reclassify === 'IN_PROGRESS') return 'CLASSIFYING';
  const isFailed = item.processStatus === 'FAILED';
  const failedStatus = isFailed ? FAILED_STATUS[item.retry] : null;
  if (failedStatus !== null) return failedStatus;
  const isUnreadable = isFailed || item.contentUnreadable || item.linkOnly;
  return isUnreadable && !hasMemo(item) ? 'MEMO_NEEDED' : null;
}

/** 저장한 원문 주소를 열 수 없을 때 [보러가기] 바로 위 안내 (PRD 4-3 예외) */
export const ORIGINAL_UNAVAILABLE_NOTICE = {
  title: '원문 정보를 가져올 수 없어요.',
  description: '저장한 링크와 메모는 그대로 남아 있어요.',
} as const;

/** 오늘 더 다시 정리할 수 있는 횟수 (I-4 `retry`) */
export function retryRemainingLabel(retry: ItemDailyLimit) {
  return `오늘 ${Math.max(retry.limit - retry.used, 0)}회 남음`;
}

/**
 * 정리 전 · 정리 중이거나, 메모로 분류 중이거나, 카테고리 있는 정리 실패를 다시 정리하는 중 — 끝날 때까지 상세를 다시 받는다.
 * 정리 전 · 정리 중 상세에 머무는 동안 정리가 끝나면 정리 완료 · 실패 화면으로 바뀐다(#269)
 */
export function isDetailInProgress(item: ItemDetail) {
  return (
    isOrganizing(item) ||
    item.reclassify === 'IN_PROGRESS' ||
    item.retry === 'IN_PROGRESS'
  );
}

// ── 상세 제목 ────────────────────────────────────────────────

/**
 * 상세 큰 제목 — 제목이 없으면 원문 주소(시안 "콘텐츠 제목 또는 URL", #226).
 * 플랫폼 이름은 바로 위 줄에 이미 있어 제목 자리에 쓰지 않는다
 */
export function detailTitle(item: Pick<ItemDetail, 'title' | 'originalUrl'>) {
  return item.title || item.originalUrl;
}

// ── 상세 메모 · 카테고리 ───────────────────────────────────

/**
 * 메모 · 카테고리를 고칠 수 있나 — 정리 완료 · 정리 실패만. 정리 전 · 정리 중은 서버가 409 로 막는다 (spec S-6 · S-7, PRD 4-1 (12/9)).
 * 동의 철회는 따로 본다 — 막아도 버튼은 숨기지 않고 안내 창을 띄운다 (COMMON-03)
 */
export function canEditItem(item: Pick<ItemDetail, 'processStatus'>) {
  return item.processStatus === 'DONE' || item.processStatus === 'FAILED';
}

/** 없는 · 지운 · 다른 회원의 저장물(404) — 상세가 없는 저장물로 정리하고 돌아간다. 실패로 알리지 않는다 */
export function isMissingItemError(error: unknown) {
  return error instanceof ApiError && error.status === 404;
}

/** 상세에 띄우는 토스트 — 메모 · 카테고리 결과. `undo` 가 있으면 스낵바 [실행취소] */
export interface DetailToast {
  message: string;
  status: 'default' | 'positive' | 'negative';
  undo: (() => void) | null;
}

/** 메모가 최대 길이에 닿았을 때 칸 아래 안내 */
export const MEMO_LIMIT_ERROR = `메모는 ${MEMO_MAX_LENGTH}자까지 입력할 수 있어요.`;

/** 메모를 저장할 때 보낼 일 — `none` 그대로, `save` 쓰기 · 고치기, `delete` 지우기 */
export type MemoChange = 'none' | 'save' | 'delete';

/**
 * 메모를 저장할 때 보낼 일. 서버처럼 앞뒤 공백을 빼고 저장된 메모와 견준다 — 같으면 보내지 않는다.
 * 비우거나 공백만 남기면 지운 것과 같다 (INSIGHT-05, spec S-6)
 */
export function memoChange(saved: string | null, draft: string): MemoChange {
  const next = draft.trim();
  if (next === (saved ?? '')) return 'none';
  return next === '' ? 'delete' : 'save';
}

/**
 * 동의를 철회해 정리가 멈춘 저장물 — 상세에 들어가지 못한다 (PRD COMMON-03, spec 6절 "동의를 철회한 동안" 1).
 * 스펙은 철회 중 정리 중이던 저장물도 정리 전(`PENDING`)으로 준다고 하지만(spec S-3 `processStatus`),
 * 실제 S-3 은 철회 전에 정리 중이던 저장물을 `PROCESSING` 으로 준다(12/10 점검 — 같은 때 가져오기 목록 칩은 `PENDING`).
 * 철회 중에는 정리가 돌지 않아(PRD "철회 때 정리 중이던 저장물은 정리를 멈추고 '정리 전'으로 보인다") 정리 중도 멈춘 것으로 본다
 */
export function isStoppedByConsent(
  item: Pick<ItemDetail, 'processStatus'>,
  consentWithdrawn: boolean,
) {
  return consentWithdrawn && isOrganizing(item);
}

/** 상세를 떠나는 까닭 — 없는 저장물(404)이면 돌아간 화면에 알리고, 동의 철회로 막힌 저장물은 있는 저장물이라 알리지 않는다 (#273) */
export type DetailLeaveReason = 'not-found' | 'stopped-by-consent';

/** 상세를 떠나야 하면 그 까닭, 아니면 null. 둘 다면 없는 저장물이 앞선다 — 저장물이 없으면 동의와 상관없이 없는 것이다 */
export function detailLeaveReason(
  errors: unknown[],
  item: Pick<ItemDetail, 'processStatus'>,
  consentWithdrawn: boolean,
): DetailLeaveReason | null {
  if (errors.some(isMissingItemError)) return 'not-found';
  if (isStoppedByConsent(item, consentWithdrawn)) return 'stopped-by-consent';
  return null;
}

// ── 상세 진입 ─────────────────────────────────────────

/** 상세 주소의 번호(저장물 · 답변). 앞에 0 없는 양의 정수만 받고, 아니면 null */
export function parseItemId(segment: string) {
  if (!/^[1-9]\d*$/.test(segment)) return null;
  const itemId = Number(segment);
  return Number.isSafeInteger(itemId) ? itemId : null;
}

/** 들어온 화면마다 돌아갈 곳과 S-11 조회 기록 값 */
const COLLECTION_ITEM_NAVIGATION = {
  dashboard: { backHref: ROUTES.collection, entryPath: 'DASHBOARD' },
  all: { backHref: ROUTES.collectionAll, entryPath: 'COLLECTION' },
  // 앞 기록이 있으면 보던 카테고리로 돌아간다. 주소로 바로 들어왔을 때만 전체 목록이다
  category: { backHref: ROUTES.collectionAll, entryPath: 'CATEGORY' },
  unconfirmed: {
    backHref: ROUTES.collectionUnconfirmed,
    entryPath: 'COLLECTION',
  },
  bookmarked: {
    backHref: ROUTES.collectionBookmarked,
    entryPath: 'COLLECTION',
  },
  attention: {
    backHref: ROUTES.collectionAttention,
    entryPath: 'ATTENTION',
  },
  import: { backHref: ROUTES.import, entryPath: 'IMPORT_DETAIL' },
  duplicate: { backHref: ROUTES.collection, entryPath: 'DUPLICATE' },
  chat: { backHref: ROUTES.chat, entryPath: 'CHAT' },
} as const satisfies Record<
  CollectionItemSource,
  { backHref: string; entryPath: ViewEntryPath }
>;

/** 주소의 진입 값은 등록된 화면으로만 돌아갈 수 있게 확인한다. 답변 번호(`message`)는 채팅에서 열었을 때만 읽는다 */
export function collectionItemNavigation(
  source: string | string[] | undefined,
  message: string | null,
) {
  const match = Object.entries(COLLECTION_ITEM_NAVIGATION).find(
    ([key]) => key === source,
  );
  const navigation =
    match === undefined ? COLLECTION_ITEM_NAVIGATION.all : match[1];
  return {
    ...navigation,
    messageId:
      navigation.entryPath === 'CHAT' && message !== null
        ? parseItemId(message)
        : null,
  };
}

export type CollectionItemNavigation = ReturnType<
  typeof collectionItemNavigation
>;

// ── 상세 게시물 임베드 ───────────────────────────────────────

export type EmbedKind = 'X' | 'INSTAGRAM';

/** 임베드할 게시물 — 공식 스크립트에 넘길 값(`source`)은 X 는 게시물 번호, 인스타그램은 게시물 주소다 */
export interface EmbedTarget {
  kind: EmbedKind;
  source: string;
}

const X_HOSTS = new Set([
  'x.com',
  'www.x.com',
  'mobile.x.com',
  'twitter.com',
  'www.twitter.com',
  'mobile.twitter.com',
]);
const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com']);

/** `/<아이디>/status/<번호>` · `/i/web/status/<번호>` */
const X_POST_PATH = /^\/(?:[A-Za-z0-9_]+|i\/web)\/status\/(\d+)(?:\/|$)/;
/** `/p/<코드>` · `/reel/<코드>`, 앞에 계정 이름이 붙은 주소도 */
const INSTAGRAM_POST_PATH =
  /^\/(?:[A-Za-z0-9_.]+\/)?(p|reel)\/([A-Za-z0-9_-]+)(?:\/|$)/;

/**
 * 상세 이미지 자리에 임베드할 게시물 (PRD IMPORT-05 12/5 확정). 서버가 따로 알려 주지 않아 원본 주소로 가린다.
 * 인스타그램 공개 게시물 · 릴스와 X 공개 게시물만 — 프로필 · 타임라인 · 스토리 등 다른 주소는 null 이라 대체 이미지 그대로다
 */
export function embedTarget(url: string): EmbedTarget | null {
  if (!URL.canParse(url)) return null;
  const { protocol, hostname, pathname } = new URL(url);
  if (protocol !== 'https:' && protocol !== 'http:') return null;
  const host = hostname.toLowerCase();

  if (X_HOSTS.has(host)) {
    const match = X_POST_PATH.exec(pathname);
    return match === null ? null : { kind: 'X', source: match[1] };
  }
  if (INSTAGRAM_HOSTS.has(host)) {
    const match = INSTAGRAM_POST_PATH.exec(pathname);
    return match === null
      ? null
      : {
          kind: 'INSTAGRAM',
          source: `https://www.instagram.com/${match[1]}/${match[2]}/`,
        };
  }
  return null;
}

// ── 이미지 크게 보기 ─────────────────────────────────────────

export interface Point {
  x: number;
  y: number;
}

interface Tap {
  /** 누른 때 (ms) */
  time: number;
  at: Point;
}

/** 이미지를 몇 배로 키웠는지 담는 CSS 변수. 1 이 화면에 맞춘 크기다 */
export const IMAGE_ZOOM_PROPERTY = '--image-zoom';

/** 세로가 가로의 몇 배를 넘으면 긴 캡처인가 (PRD IMPORT-09) */
const LONG_IMAGE_RATIO = 3;
// 4배 · 2배는 웹이 정해 디자인 확인을 받았다(12/29) — 줄여서 보관한 이미지(긴 변 2,576px)라 4배를 넘기면 흐려지기만 한다
const MAX_IMAGE_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_DISTANCE_PX = 24;

/**
 * 크게 볼 때의 이미지 폭 (시안 "이미지 크게보기"). 틀(`container-type: size`)을 기준으로 잰다.
 * 전체가 한 화면에 들어가게 맞추고, 긴 캡처만 가로를 꽉 채워 세로로 스크롤한다
 */
export function viewerImageWidth({
  width,
  height,
}: {
  width: number;
  height: number;
}) {
  const fitted =
    height > width * LONG_IMAGE_RATIO
      ? '100cqw'
      : `min(100cqw, ${(100 * width) / height}cqh)`;
  return `calc(${fitted} * var(${IMAGE_ZOOM_PROPERTY}, 1))`;
}

export function clampImageZoom(zoom: number) {
  return Math.min(Math.max(zoom, 1), MAX_IMAGE_ZOOM);
}

/** 두 번 누르면 키우고, 이미 키웠으면 화면에 맞춘 크기로 되돌린다 */
export function toggleImageZoom(zoom: number) {
  return zoom > 1 ? 1 : DOUBLE_TAP_ZOOM;
}

/** 같은 자리를 이어서 두 번 눌렀나 */
export function isDoubleTap(first: Tap, second: Tap) {
  return (
    second.time - first.time <= DOUBLE_TAP_MS &&
    Math.hypot(second.at.x - first.at.x, second.at.y - first.at.y) <=
      DOUBLE_TAP_DISTANCE_PX
  );
}
