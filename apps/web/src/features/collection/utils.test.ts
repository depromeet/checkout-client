// 잡으려는 실패: 북마크를 연달아 누르다 실패하면 화면이 서버와 다른 상태로 남거나, 북마크 개수가 틀어짐
// 최근 담아둔 정보의 칸 수·순서와 한국 자정 기준 저장 시점(7일 뒤 날짜 · 다른 해)을 확인한다.
// 카테고리 선택 시트가 0개인 카테고리를 보이거나 지금 보는 카테고리를 빼는 것(#449),
// 목록 카드가 정리 중 · 정리 멈춤을 잘못 가르거나 제목 줄이 비는 것(#449),
// 썸네일 비율에 따라 흐린 배경(blur)과 자르기(crop)를 잘못 고르는 것, 메모 없는 C 카드의 제목 줄이 비는 것,
// 지운 저장물이 최근 저장한 정보에 남거나 다른 저장물이 빠지는 것,
// 미확인 카드 폴더에 썸네일 없는 자리나 쓸 수 없는 주소를 넣는 것,
// 카테고리 진열대가 0개인 카테고리를 보이거나, 순서가 틀리거나, 기타나 하나뿐인 카테고리에 PICK 을 붙이는 것(#446),
// 인사이트 그림의 빈자리를 채우지 않거나 그림이 하나도 없는데 빨간 폴더로 넘기지 않는 것(#446),
// 목록에서 고른 카테고리 · 탭 · "미확인만 보기"가 주소를 거치며 바뀌는 것, 이미지만 있는데 빈 링크 탭을 먼저 여는 것(#449),
// 멈춘 것이 없는데 정리가 멈췄다고 안내하거나, 다른 탭 · 북마크에 멈춘 것이 있는데 안내하지 않는 것(#449),
// 받아 둔 목록이 있는데 실패 화면으로 바꾸거나, 로그인 화면으로 옮기는 중에 실패 화면이 스치는 것(#449),
// 정리 중인데 현황을 다시 받지 않거나 동의를 철회한 동안에도 계속 받는 것, 정리 결과가 바뀐 것을 놓치거나 상관없는 변화로 다시 받는 것(#446),
// 진열대 + 가 다음에 채워질 칸이 아닌 곳에 붙는 것,
// 다시 정리 요청이 실패했는데 알리지 않거나, 화면이 바뀌어 아는 실패까지 알리는 것(#368),
// 접히는 카드가 다른 자리로 튀거나 다시 들어온 카드까지 접는 것, 접던 카드가 묶음이 비면서 도로 펴지는 것(#453),
// 다시 정리한 결과의 개수를 잘못 세거나 상세에서 지운 것까지 정리했다고 세는 것, 현황이 지켜보지 않아 "정리 중"에 멈추는 것(#453),
// 자정이 지나 횟수가 새로 채워졌는데 [다시 정리하기]가 숨은 채 남는 것(#453),
// 상세 재분류 칸이 서버 상태와 다른 안내 · 버튼을 보이는 것,
// 정리 실패 저장물의 메모 자동 분류 중에 실패 안내 · [다시 정리하기]가 남거나 재분류 칸과 분류 중 안내가 두 번 보이는 것(#266),
// 카테고리가 있는 정리 실패 저장물에 실패 원인이 보이지 않는 것(#424),
// 저장물 상세에서 진입한 화면으로 돌아가지 못하거나 외부 주소로 이동하는 것,
// 상세 주소의 잘못된 저장물 번호로 서버를 부르는 것,
// 인스타그램 · X 프로필 · 스토리 같은 게시물이 아닌 주소를 임베드하거나 게시물 주소를 놓치는 것,
// 정리 전 · 정리 중 저장물의 메모 · 카테고리를 고치게 하는 것, 바뀌지 않은 메모를 보내거나 비운 메모를 저장으로 보내는 것,
// 동의를 철회해 정리가 멈춘 저장물(정리 전 · 서버가 정리 중으로 주는 것 포함)의 상세를 보여 주는 것,
// 정리 전 · 정리 중 상세가 시안(4056:22757 · 4056:22833)과 다른 배지 · 안내를 보이거나 메모 아래 재분류 칸을 남기는 것(#269),
// 정리 전 · 정리 중 상세에 머무는 동안 다시 받지 않아 정리가 끝나도 화면이 그대로인 것(#269)
import { describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import {
  type BookmarkAction,
  type BookmarkRequest,
  type ShelfSlot,
  advanceRetryJobs,
  bookmarkCountDelta,
  canEditItem,
  collectionItemNavigation,
  detailBadge,
  detailTitle,
  detailLeaveReason,
  detailNotice,
  detailStatusButton,
  embedTarget,
  fillShelfSlots,
  findBookmarked,
  firstItemType,
  hasOrganizingChange,
  hasStoppedNotice,
  isLoadFailure,
  insightArt,
  isDetailInProgress,
  isFirstBookmarkPress,
  isRetryJobSettled,
  isStoppedByConsent,
  listCardStatus,
  listCardTitle,
  listViewHref,
  memoChange,
  nextBookmarkAction,
  nextLeavingCards,
  parseItemId,
  pickableCategories,
  isMemoAutoClassifying,
  reclassifyNotice,
  retryOutcome,
  retryOutcomeToast,
  retryPollInterval,
  retryRemainingLabel,
  savedAgoLabel,
  shelfCategories,
  shelfItemTitle,
  shouldNotifyRetryFailure,
  summaryPollInterval,
  thumbnailFit,
  toListView,
  unconfirmedThumbnail,
  withLeavingCards,
} from '@/features/collection/utils';
import { ApiError, SessionExpiredError } from '@/lib/api/api-error';
import { itemCardSchema } from '@/lib/api/collection-item.schema';
import {
  type AttentionItem,
  attentionItemSchema,
} from '@/lib/api/get-attention-items.schema';
import {
  getItemSummarySchema,
  summaryCategorySchema,
} from '@/lib/api/get-item-summary.schema';
import { getItemSchema, type RetryState } from '@/lib/api/get-item.schema';
import { getItemsSchema } from '@/lib/api/get-items.schema';
import {
  type ItemListData,
  removeSummaryItem,
  shiftListCount,
} from '@/lib/query/collection-cache';
import { ROUTES } from '@/lib/routes';

type Step =
  | { type: 'press'; current: boolean | null }
  | { type: 'result'; succeeded: boolean };

/**
 * 누름과 결과를 차례로 넣고, 결과마다 할 일을 돌려준다. 뮤테이션 캐시가 하는 대로 흉내 낸다 —
 * 누르면 요청이 줄 끝에 pending 으로 들어가고, 결과는 맨 앞 pending 이 받는다(`scope`).
 * 결과를 받은 요청은 할 일을 정한 뒤에 끝난 상태로 바뀐다(콜백을 다 돌린 뒤 상태를 바꾼다)
 */
function run(steps: Step[], start: BookmarkRequest[] = []) {
  let requests = start;
  const actions: BookmarkAction[] = [];
  for (const step of steps) {
    if (step.type === 'press') {
      const pending: BookmarkRequest = {
        bookmarked: step.current !== true,
        status: 'pending',
        press: null,
      };
      const withPressed = [...requests, pending];
      const press = {
        first: isFirstBookmarkPress(withPressed),
        before: step.current,
      };
      requests = [...requests, { ...pending, press }];
      continue;
    }
    actions.push(nextBookmarkAction(requests, step.succeeded));
    const index = requests.findIndex((request) => request.status === 'pending');
    const status = step.succeeded ? 'success' : 'error';
    requests = requests.map((request, at) =>
      at === index ? { ...request, status } : request,
    );
  }
  return { actions, requests };
}

/** 북마크 상태가 `current` 인 저장물을 누른다 — 켜져 있으면 끄고, 아니면 켠다 */
const press = (current: boolean | null): Step => ({ type: 'press', current });
const success: Step = { type: 'result', succeeded: true };
const failure: Step = { type: 'result', succeeded: false };
const none: BookmarkAction = { type: 'none' };
/** 마지막 결과가 성공 — 그 값이 최종 상태 */
const settled = (bookmarked: boolean): BookmarkAction => ({
  type: 'settle',
  bookmarked,
  revert: false,
});
/** 마지막 결과가 실패 — 서버가 확인해 준 값으로 되돌린 뒤 정리 */
const reverted = (bookmarked: boolean): BookmarkAction => ({
  type: 'settle',
  bookmarked,
  revert: true,
});

describe('nextBookmarkAction', () => {
  it('한 번 눌러 성공하면 그 값으로 정리한다', () => {
    const { actions } = run([press(false), success]);
    expect(actions).toEqual([settled(true)]);
  });

  it('한 번 눌러 실패하면 누르기 전 상태로 되돌린다', () => {
    const { actions } = run([press(false), failure]);
    expect(actions).toEqual([reverted(false)]);
  });

  it('켜기 → 끄기 → 켜기에서 첫 켜기만 실패하면 되돌리지 않는다 — 마지막 켜기가 최종 상태다', () => {
    // 꺼진 저장물을 켜고(화면 켜짐) 끄고(꺼짐) 다시 켠다(켜짐). 결과는 누른 순서대로 온다
    const { actions } = run([
      press(false),
      press(true),
      press(false),
      failure,
      success,
      success,
    ]);
    expect(actions).toEqual([none, none, settled(true)]);
  });

  it('켜기 → 끄기가 모두 실패하면 처음 상태(꺼짐)로 되돌린다', () => {
    const { actions } = run([press(false), press(true), failure, failure]);
    expect(actions).toEqual([none, reverted(false)]);
  });

  it('앞 요청이 성공한 뒤 마지막 요청이 실패하면, 누르기 전이 아니라 서버가 확인해 준 상태로 되돌린다', () => {
    const { actions } = run([press(false), press(true), success, failure]);
    expect(actions).toEqual([none, reverted(true)]);
  });

  it('끄기 → 켜기에서 끄기만 성공하면, 켜기 실패 때 꺼짐으로 되돌리고 꺼짐으로 정리한다 — 북마크 목록에서 뺀다', () => {
    // 끄기 성공 때는 캐시가 이미 켜짐(뒤 켜기)이라 정리하지 않는다. 정리는 마지막 결과에서 한 번
    const { actions } = run([press(true), press(false), success, failure]);
    expect(actions).toEqual([none, reverted(false)]);
  });

  it('켜기 → 끄기에서 켜기가 먼저 성공해도 정리하지 않는다 — 뒤 끄기가 끝나기 전에 북마크 목록을 다시 받지 않게', () => {
    const { actions } = run([press(false), press(true), success, success]);
    expect(actions).toEqual([none, settled(false)]);
  });

  it('줄이 끝난 뒤 다시 누르면 그때의 캐시 값에서 새로 시작한다 — 앞 줄의 성공이 캐시에 남아 있어도', () => {
    // 앞 줄은 켜기 성공. 그 뒤 다른 기기에서 꺼서 다시 받은 캐시는 꺼짐. 켜기가 실패하면 꺼짐으로
    const { actions } = run([press(false), success, press(false), failure]);
    expect(actions).toEqual([settled(true), reverted(false)]);
  });

  it('캐시 어디에도 없던 저장물이면 되돌릴 값을 몰라 다시 받는다', () => {
    const { actions } = run([press(null), failure]);
    expect(actions).toEqual([{ type: 'refetch' }]);
  });

  it('줄의 첫 요청이 뮤테이션 캐시에서 지워졌으면 되돌릴 값을 몰라 다시 받는다', () => {
    // 첫 요청(기록 first)이 지워지고 두 번째 요청만 남은 줄
    const orphan: BookmarkRequest = {
      bookmarked: false,
      status: 'pending',
      press: { first: false, before: true },
    };
    const { actions } = run([failure], [orphan]);
    expect(actions).toEqual([{ type: 'refetch' }]);
  });
});

// ── 캐시 고치기 ───────────────────────────────────────

const cardInput: z.input<typeof itemCardSchema> = {
  itemId: 1,
  cardType: 'A',
  title: '주말 브런치 맛집 정리',
  thumbnailUrl: 'https://example.com/thumb.png',
  platform: 'YOUTUBE',
  platformName: '유튜브',
  savedAt: '2026-12-12T03:00:00Z',
  memo: null,
  confirmed: false,
  bookmarked: false,
};

function listData(pages: z.input<typeof getItemsSchema>[]): ItemListData {
  return {
    pages: pages.map((page) => getItemsSchema.parse(page)),
    pageParams: pages.map((_, index) => (index === 0 ? null : `c${index}`)),
  };
}

describe('bookmarkCountDelta', () => {
  it('켜면 1, 끄면 -1, 캐시가 이미 그 상태면 0', () => {
    expect(bookmarkCountDelta(false, true)).toBe(1);
    expect(bookmarkCountDelta(true, false)).toBe(-1);
    expect(bookmarkCountDelta(true, true)).toBe(0);
    expect(bookmarkCountDelta(null, true)).toBe(1);
  });
});

describe('shiftListCount', () => {
  it('전체 개수가 있는 첫 쪽만 움직인다', () => {
    const data = listData([
      { count: 3, items: [cardInput], nextCursor: 'c1' },
      { count: null, items: [], nextCursor: null },
    ]);
    const shifted = shiftListCount(data, -1, null);
    expect(shifted.pages.map((page) => page.count)).toEqual([2, null]);
  });

  it('비어 있거나 첫 쪽에 개수가 없으면 그대로 둔다', () => {
    const empty = listData([]);
    expect(shiftListCount(empty, 1, null)).toBe(empty);
    const noCount = listData([{ count: null, items: [], nextCursor: null }]);
    expect(shiftListCount(noCount, 1, null)).toBe(noCount);
  });
});

describe('findBookmarked', () => {
  const summary = getItemSummarySchema.parse({
    unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
    total: { count: 1 },
    bookmarked: { count: 1 },
    recent: [{ ...cardInput, bookmarked: true }],
  } satisfies z.input<typeof getItemSummarySchema>);

  const list = listData([{ count: 1, items: [cardInput], nextCursor: null }]);

  it('상세가 있으면 카드보다 상세를 믿는다', () => {
    const detail = getItemSchema.parse({
      itemId: 1,
      title: '주말 브런치 맛집 정리',
      thumbnailUrl: null,
      platform: 'YOUTUBE',
      platformName: '유튜브',
      savedAt: '2026-12-12T03:00:00Z',
      originalUrl: 'https://www.youtube.com/watch?v=abc123',
      confirmed: false,
      bookmarked: false,
      memo: null,
      category: null,
      processStatus: 'DONE',
      failReason: null,
      retry: 'HIDDEN',
      linkOnly: false,
      reclassify: 'HIDDEN',
      reclassifyResult: null,
    } satisfies z.input<typeof getItemSchema>);
    expect(findBookmarked(1, detail, summary, [list])).toBe(false);
  });

  it('상세가 없으면 최근 저장한 정보 · 목록 카드에서 찾고, 어디에도 없으면 null', () => {
    expect(findBookmarked(1, undefined, summary, [list])).toBe(true);
    expect(findBookmarked(1, undefined, undefined, [list])).toBe(false);
    expect(findBookmarked(2, undefined, summary, [list])).toBeNull();
  });
});

// ── 컬렉션 탭 (대시보드) ──────────────────────────────

describe('removeSummaryItem', () => {
  it('최근 저장한 정보에서 그 저장물만 뺀다', () => {
    const summary = getItemSummarySchema.parse({
      unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
      total: { count: 2 },
      bookmarked: { count: 0 },
      recent: [cardInput, { ...cardInput, itemId: 2 }],
    } satisfies z.input<typeof getItemSummarySchema>);

    expect(
      removeSummaryItem(summary, 1).recent.map((item) => item.itemId),
    ).toEqual([2]);
  });
});

describe('shelfCategories', () => {
  /** 서버가 주는 순서(카테고리 고정 순서)대로 적는다 */
  function shelf(counts: [code: string, count: number][]) {
    const categories = counts.map(([code, count]) =>
      summaryCategorySchema.parse({
        code,
        name: code,
        count,
        thumbnailUrl: null,
      }),
    );
    return shelfCategories(categories).map(({ code, isPick }) =>
      isPick ? `${code} PICK` : code,
    );
  }

  it('많이 담은 순서로 놓고 0개인 카테고리는 뺀다', () => {
    expect(
      shelf([
        ['PLACE', 3],
        ['SHOPPING', 0],
        ['DESIGN', 12],
      ]),
    ).toEqual(['DESIGN PICK', 'PLACE']);
  });

  it('개수가 같으면 받은 순서를 지키고 PICK 은 앞의 하나에만 붙는다', () => {
    expect(
      shelf([
        ['LIFESTYLE', 1],
        ['PLACE', 5],
        ['DESIGN', 5],
      ]),
    ).toEqual(['PLACE PICK', 'DESIGN', 'LIFESTYLE']);
  });

  it('기타는 가장 많아도 맨 뒤다', () => {
    expect(
      shelf([
        ['PLACE', 1],
        ['ETC', 30],
        ['NEW_CATEGORY', 2],
      ]),
    ).toEqual(['NEW_CATEGORY PICK', 'PLACE', 'ETC']);
  });

  it.each(['PLACE', 'ETC'])('%s 하나만 보이면 PICK 이 없다', (code) => {
    expect(shelf([[code, 3]])).toEqual([code]);
  });
});

describe('pickableCategories', () => {
  const categories = [
    { code: 'PLACE', name: '맛집·장소', count: 0, thumbnailUrl: null },
    { code: 'DESIGN', name: '디자인·아이디어', count: 2, thumbnailUrl: null },
    { code: 'BENEFIT', name: '쿠폰·티켓', count: 5, thumbnailUrl: null },
    { code: 'ETC', name: '기타', count: 9, thumbnailUrl: null },
  ];
  const codes = (selected: string | null) =>
    pickableCategories(categories, selected).map(({ code }) => code);

  it('저장물이 있는 카테고리만 진열대와 같은 순서로 고른다', () => {
    expect(codes(null)).toEqual(['BENEFIT', 'DESIGN', 'ETC']);
  });

  it('지금 보는 카테고리는 0개가 돼도 남긴다', () => {
    expect(codes('PLACE')).toEqual(['BENEFIT', 'DESIGN', 'PLACE', 'ETC']);
  });
});

describe('insightArt', () => {
  const url = (id: number) => `https://example.com/${id}.png`;

  it.each([
    { name: '3장이면 그대로', urls: [1, 2, 3], art: [url(1), url(2), url(3)] },
    { name: '모자라면 대체 이미지 자리', urls: [1], art: [url(1), null, null] },
    { name: '없으면 빨간 폴더', urls: [], art: [] },
  ])('$name', ({ urls, art }) => {
    expect(insightArt(urls.map(url))).toEqual(art);
  });

  it('쓸 수 없는 주소만 있으면 빨간 폴더다', () => {
    expect(insightArt(['javascript:alert(1)'])).toEqual([]);
  });
});

describe('fillShelfSlots', () => {
  const card = (itemId: number) =>
    itemCardSchema.parse({ ...cardInput, itemId });

  it('저장물이 4개면 받은 순서대로 4칸을 채운다', () => {
    const slots = fillShelfSlots([card(4), card(3), card(2), card(1)]);

    expect(
      slots.map((slot) => (slot.kind === 'item' ? slot.item.itemId : null)),
    ).toEqual([4, 3, 2, 1]);
  });

  it('저장물이 모자라면 남는 칸을 대체 그래픽으로 채워 4칸을 지킨다', () => {
    const slots = fillShelfSlots([card(7), card(6)]);

    expect(slots.map((slot) => slot.kind)).toEqual([
      'item',
      'item',
      'filler',
      'filler',
    ]);
  });

  it('저장물이 0개면 4칸 모두 대체 그래픽이다', () => {
    expect(fillShelfSlots([]).map((slot) => slot.kind)).toEqual([
      'filler',
      'filler',
      'filler',
      'filler',
    ]);
  });
  it('저장물이 0개면 4칸 모두 + 를 붙이고, 화면 낭독기로 닿는 버튼은 첫 칸 하나다', () => {
    expect(fillShelfSlots([]).map(addButton)).toEqual([
      'button',
      'pointerOnly',
      'pointerOnly',
      'pointerOnly',
    ]);
  });

  it('저장물이 있으면 다음에 채워질 빈 칸 하나에만 + 를 붙인다', () => {
    expect(fillShelfSlots([card(7), card(6)]).map(addButton)).toEqual([
      'none',
      'none',
      'button',
      'none',
    ]);
  });

  it('저장물이 4개면 + 를 붙일 칸이 없다', () => {
    expect(
      fillShelfSlots([card(4), card(3), card(2), card(1)]).map(addButton),
    ).toEqual(['none', 'none', 'none', 'none']);
  });
});

const addButton = (slot: ShelfSlot) =>
  slot.kind === 'filler' ? slot.addButton : 'none';

describe('unconfirmedThumbnail', () => {
  it('서버가 고른 썸네일 주소를 그대로 쓴다', () => {
    expect(unconfirmedThumbnail('https://img.example.com/1.png')).toBe(
      'https://img.example.com/1.png',
    );
  });

  it('썸네일이 없거나 안전하지 않은 주소면 빈 폴더를 그리도록 null 이다', () => {
    expect(unconfirmedThumbnail(null)).toBeNull();
    expect(unconfirmedThumbnail('javascript:alert(1)')).toBeNull();
  });
});

describe('shelfItemTitle', () => {
  const item = (input: Partial<z.input<typeof itemCardSchema>>) =>
    itemCardSchema.parse({ ...cardInput, ...input });

  it('A · B 는 제목을 그대로 보여 준다', () => {
    expect(shelfItemTitle(item({ cardType: 'B', title: 'UX 요약' }))).toEqual({
      text: 'UX 요약',
      isPlaceholder: false,
    });
  });

  it('C 는 메모를 따옴표로 감싸 보여 준다', () => {
    expect(
      shelfItemTitle(
        item({ cardType: 'C', title: null, memo: '성수 베이커리' }),
      ),
    ).toEqual({ text: '“성수 베이커리”', isPlaceholder: false });
  });

  it('메모 없는 C 는 플랫폼 이름으로 기본 문구를 만들고, 플랫폼 이름도 없으면 비운다', () => {
    expect(
      shelfItemTitle(
        item({
          cardType: 'C',
          title: null,
          memo: null,
          platformName: '인스타그램',
        }),
      ),
    ).toEqual({ text: '인스타그램에서 담은 링크', isPlaceholder: true });
    expect(
      shelfItemTitle(
        item({ cardType: 'C', title: null, memo: null, platformName: null }),
      ),
    ).toBeNull();
  });
});

describe('thumbnailFit', () => {
  it('가로로 넓은 썸네일은 흐린 배경 위에 잘리지 않게 놓는다', () => {
    expect(thumbnailFit(400, 300)).toBe('blur');
  });

  it('세로로 긴 썸네일과 정사각형은 칸에 맞게 자른다', () => {
    expect(thumbnailFit(1080, 1920)).toBe('crop');
    expect(thumbnailFit(500, 500)).toBe('crop');
  });
});

describe('savedAgoLabel', () => {
  // 시각은 한국 시간(+09:00)으로 적는다 — 시험은 한국이 아닌 기기 시간대에서 돈다(vitest.setup.ts)
  const now = new Date('2026-12-07T09:00:00+09:00');

  it('같은 날이면 오늘', () => {
    expect(savedAgoLabel('2026-12-07T00:05:00+09:00', now)).toBe('오늘 저장');
  });

  it('24시간이 안 지났어도 한국 자정을 넘겼으면 1일 전', () => {
    expect(savedAgoLabel('2026-12-06T23:50:00+09:00', now)).toBe('1일 전 저장');
  });

  it('UTC 날짜가 달라도 한국 날짜가 같으면 오늘', () => {
    // UTC 로는 저장 12/6 23:00, 지금 12/7 00:00
    expect(savedAgoLabel('2026-12-06T23:00:00Z', now)).toBe('오늘 저장');
  });

  it('7일까지는 며칠 전, 8일부터는 날짜로 보인다', () => {
    expect(savedAgoLabel('2026-11-30T12:00:00+09:00', now)).toBe('7일 전 저장');
    expect(savedAgoLabel('2026-11-29T12:00:00+09:00', now)).toBe('11.29 저장');
    expect(savedAgoLabel('2026-02-03T12:00:00+09:00', now)).toBe('02.03 저장');
  });

  it('해가 다르면 두 자리 해를 붙인다', () => {
    expect(savedAgoLabel('2025-11-30T12:00:00+09:00', now)).toBe(
      '25.11.30 저장',
    );
  });

  it('해가 바뀌어도 7일까지는 며칠 전이고, 해는 한국 날짜로 가른다', () => {
    const newYear = new Date('2027-01-05T09:00:00+09:00');
    expect(savedAgoLabel('2026-12-30T12:00:00+09:00', newYear)).toBe(
      '6일 전 저장',
    );
    // UTC 로는 2026-12-31 이지만 한국은 2027-01-01 이다
    expect(
      savedAgoLabel(
        '2026-12-31T15:30:00Z',
        new Date('2027-02-01T09:00:00+09:00'),
      ),
    ).toBe('01.01 저장');
  });
});

describe('listCardStatus', () => {
  it.each([
    { processStatus: 'PENDING', withdrawn: false, status: 'ORGANIZING' },
    { processStatus: 'PROCESSING', withdrawn: false, status: 'ORGANIZING' },
    { processStatus: 'PROCESSING', withdrawn: true, status: 'STOPPED' },
    { processStatus: 'FAILED', withdrawn: false, status: 'READY' },
    { processStatus: 'DONE', withdrawn: true, status: 'READY' },
  ] as const)(
    '$processStatus · 동의 철회 $withdrawn 이면 $status',
    ({ processStatus, withdrawn, status }) => {
      expect(listCardStatus({ processStatus }, withdrawn)).toBe(status);
    },
  );
});

describe('listCardTitle', () => {
  const base = {
    cardType: 'C',
    title: null,
    memo: null,
    platformName: null,
    originalUrl: 'https://10.0.0.1/a',
  } as const;

  it.each([
    { name: '제목', item: { ...base, cardType: 'B', title: 'UX 요약' } },
    { name: '메모', item: { ...base, memo: 'UX 요약', platformName: '쿠팡' } },
  ] as const)('$name 이 있으면 그대로 보인다', ({ item }) => {
    expect(listCardTitle(item)).toBe('UX 요약');
  });

  it('메모가 비면 플랫폼 이름, 그것도 없으면 원문 주소다', () => {
    expect(listCardTitle({ ...base, memo: ' ', platformName: '쿠팡' })).toBe(
      '쿠팡에서 담은 링크',
    );
    expect(listCardTitle(base)).toBe('https://10.0.0.1/a');
  });
});

describe('detailTitle', () => {
  it('제목이 있으면 제목, 없으면 원문 주소를 쓴다(플랫폼 이름 아님, #226)', () => {
    expect(
      detailTitle({
        title: '주말 브런치 맛집 정리',
        originalUrl: 'https://a.com/x',
      }),
    ).toBe('주말 브런치 맛집 정리');
    expect(detailTitle({ title: null, originalUrl: 'https://a.com/x' })).toBe(
      'https://a.com/x',
    );
    expect(detailTitle({ title: '', originalUrl: 'https://a.com/x' })).toBe(
      'https://a.com/x',
    );
  });
});

describe('reclassifyNotice', () => {
  const detail = (patch: Partial<z.input<typeof getItemSchema>>) =>
    getItemSchema.parse({
      itemId: 1,
      title: null,
      thumbnailUrl: null,
      platform: 'OTHER',
      platformName: 'Instagram',
      savedAt: '2026-12-12T03:00:00Z',
      originalUrl: 'https://www.instagram.com/p/abc',
      confirmed: false,
      bookmarked: false,
      memo: '주말에 갈 곳',
      category: null,
      processStatus: 'DONE',
      failReason: null,
      retry: 'HIDDEN',
      linkOnly: true,
      reclassify: 'HIDDEN',
      reclassifyResult: null,
      ...patch,
    } satisfies z.input<typeof getItemSchema>);

  it('직접 재분류 중이면 분류 중 버튼을 보인다', () => {
    expect(reclassifyNotice(detail({ reclassify: 'IN_PROGRESS' }))).toEqual({
      lines: ['메모를 바탕으로 카테고리를 분류할 수 있어요.'],
      button: 'loading',
    });
  });

  it('정리 실패 저장물의 메모 자동 분류 중에는 정리 상태 칸이 안내해 재분류 칸을 그리지 않는다(#266)', () => {
    expect(
      reclassifyNotice(
        detail({
          reclassify: 'IN_PROGRESS',
          processStatus: 'FAILED',
          failReason: 'TEMPORARY',
          linkOnly: false,
        }),
      ),
    ).toBeNull();
  });

  it('못 찾음이면 직접 고르라고, 오류면 문제가 생겼다고 안내하고 버튼은 서버 상태를 따른다', () => {
    const lines = [
      '자동으로 분류하지 못했어요.',
      '카테고리를 직접 선택해 주세요.',
    ];
    expect(
      reclassifyNotice(
        detail({
          reclassify: 'MEMO_NOT_CHANGED',
          reclassifyResult: 'NOT_FOUND',
        }),
      ),
    ).toEqual({ lines, button: 'disabled' });
    expect(
      reclassifyNotice(
        detail({ reclassify: 'HIDDEN', reclassifyResult: 'ERROR' }),
      ),
    ).toEqual({ lines: ['분류 중 문제가 발생했어요.'], button: null });
  });

  it('오늘 다섯 번을 다 쓰면 결과보다 한도 안내를 먼저 보이고 버튼은 비활성이다', () => {
    expect(
      reclassifyNotice(
        detail({ reclassify: 'LIMIT_REACHED', reclassifyResult: 'NOT_FOUND' }),
      ),
    ).toEqual({
      lines: [
        '오늘 다시 분류할 수 있는 횟수를 모두 사용했어요.',
        '내일 다시 시도할 수 있어요.',
      ],
      button: 'disabled',
    });
  });

  it('메모가 없으면 재분류 칸을 숨긴다(시안 링크만 상세, #226)', () => {
    expect(
      reclassifyNotice(detail({ reclassify: 'MEMO_NOT_CHANGED', memo: null })),
    ).toBeNull();
  });

  it('메모를 고치지 않았으면 이유와 비활성 버튼, 누를 수 있으면 켜진 버튼을 보인다', () => {
    expect(
      reclassifyNotice(detail({ reclassify: 'MEMO_NOT_CHANGED' })),
    ).toEqual({
      lines: ['메모를 수정하면 다시 분류할 수 있어요.'],
      button: 'disabled',
    });
    expect(reclassifyNotice(detail({ reclassify: 'AVAILABLE' }))).toEqual({
      lines: ['메모를 바탕으로 카테고리를 분류할 수 있어요.'],
      button: 'enabled',
    });
  });

  it.each(['PENDING', 'PROCESSING'] as const)(
    '%s 면 재분류 칸이 없다 — 안내는 상태 칸에 보인다(시안 4056:22757 · 4056:22833)',
    (processStatus) => {
      expect(
        reclassifyNotice(detail({ processStatus, reclassify: 'NOT_READY' })),
      ).toBeNull();
    },
  );

  it('재분류 버튼이 없고 분류 결과도 없으면 칸을 그리지 않는다', () => {
    expect(reclassifyNotice(detail({}))).toBeNull();
  });
});

describe('isMemoAutoClassifying', () => {
  it('정리 실패 저장물이 분류 중일 때만 메모 자동 분류로 본다', () => {
    expect(
      isMemoAutoClassifying({
        processStatus: 'FAILED',
        reclassify: 'IN_PROGRESS',
      }),
    ).toBe(true);
    expect(
      isMemoAutoClassifying({
        processStatus: 'DONE',
        reclassify: 'IN_PROGRESS',
      }),
    ).toBe(false);
    expect(
      isMemoAutoClassifying({ processStatus: 'FAILED', reclassify: 'HIDDEN' }),
    ).toBe(false);
  });
});

describe('detailNotice', () => {
  const detail = (patch: Partial<z.input<typeof getItemSchema>>) =>
    getItemSchema.parse({
      itemId: 1,
      title: '주말 브런치 맛집 정리',
      thumbnailUrl: null,
      platform: 'BLOG',
      platformName: '블로그',
      savedAt: '2026-12-12T03:00:00Z',
      originalUrl: 'https://example.com/post',
      confirmed: false,
      bookmarked: false,
      memo: '주말에 갈 곳',
      category: null,
      processStatus: 'FAILED',
      failReason: 'ACCESS_DENIED',
      retry: 'HIDDEN',
      linkOnly: false,
      reclassify: 'HIDDEN',
      reclassifyResult: null,
      ...patch,
    } satisfies z.input<typeof getItemSchema>);

  it.each([
    {
      failReason: 'TEMPORARY',
      retry: 'AVAILABLE',
      title: '일시적인 오류로 정보를 가져오지 못했어요.',
      description: '저장한 링크와 메모는 그대로 남아 있어요.',
    },
    {
      failReason: 'ACCESS_DENIED',
      retry: 'HIDDEN',
      title: '원문 정보를 가져올 수 없어요.',
      description: '저장한 링크와 메모는 그대로 남아 있어요.',
    },
    {
      failReason: 'DAILY_LIMIT',
      retry: 'WAIT_NEXT_DAY',
      title: '오늘의 정리 한도를 초과했어요.',
      description: '내일 다시 시도할 수 있어요.',
    },
  ] as const)(
    '정리 실패는 카테고리가 있어도 없어도 원인 안내를 보인다 ($failReason)',
    ({ failReason, retry, title, description }) => {
      const notice = { title, description };
      expect(detailNotice(detail({ failReason, retry }))).toEqual(notice);
      expect(
        detailNotice(
          detail({
            failReason,
            retry,
            category: { code: 'ETC', name: '기타' },
          }),
        ),
      ).toEqual(notice);
    },
  );

  it('하루 한도로 실패한 날이 지나면 "내일 다시" 안내를 뺀다', () => {
    expect(
      detailNotice(detail({ failReason: 'DAILY_LIMIT', retry: 'AVAILABLE' })),
    ).toEqual({ title: '오늘의 정리 한도를 초과했어요.', description: null });
  });

  it('링크만 저장된 자료는 메모가 없을 때만 채팅 안내를 더한다', () => {
    const linkOnly = {
      processStatus: 'DONE',
      failReason: null,
      linkOnly: true,
    } as const;
    expect(detailNotice(detail({ ...linkOnly, memo: null }))).toEqual({
      title: '링크만 담아둔 정보예요.',
      description: '메모를 남기면 채팅에서 찾을 수 있어요.',
    });
    expect(detailNotice(detail(linkOnly))).toEqual({
      title: '링크만 담아둔 정보예요.',
      description: null,
    });
  });

  it('정리 실패 저장물의 메모 자동 분류 중에는 실패 안내 대신 분류 중 안내를 보인다(시안 2982:47152, #266)', () => {
    expect(
      detailNotice(
        detail({
          failReason: 'TEMPORARY',
          retry: 'AVAILABLE',
          reclassify: 'IN_PROGRESS',
        }),
      ),
    ).toEqual({
      title: '메모를 바탕으로 카테고리를 분류하고 있어요.',
      description: null,
    });
  });

  it.each(['PENDING', 'PROCESSING'] as const)(
    '%s 면 재분류는 정리가 끝난 뒤라는 안내 한 줄을 보인다(시안 4056:22757 · 4056:22833)',
    (processStatus) => {
      expect(detailNotice(detail({ processStatus, failReason: null }))).toEqual(
        {
          title: '정리가 완료된 후 다시 분류할 수 있어요.',
          description: null,
        },
      );
    },
  );

  it('정리가 끝났으면 안내가 없다', () => {
    expect(
      detailNotice(detail({ processStatus: 'DONE', failReason: null })),
    ).toBeNull();
  });

  it('게시물 임베드를 불러오지 못하면 링크만 저장됨 설명 자리에 메모 안내 대신 실패 줄을 보인다', () => {
    const instagram = detail({
      platform: 'OTHER',
      platformName: '인스타그램',
      originalUrl: 'https://www.instagram.com/p/C1a2B3c4D5e/',
      processStatus: 'DONE',
      failReason: null,
      linkOnly: true,
      memo: null,
    });

    expect(detailNotice(instagram, { embedFailed: true })).toEqual({
      title: '링크만 담아둔 정보예요.',
      description: '게시물 미리보기를 불러오지 못했어요.',
    });
    expect(detailNotice(instagram, { embedFailed: false })).toEqual({
      title: '링크만 담아둔 정보예요.',
      description: '메모를 남기면 채팅에서 찾을 수 있어요.',
    });
  });
});

describe('detailStatusButton', () => {
  const detail = (patch: Partial<z.input<typeof getItemSchema>>) =>
    getItemSchema.parse({
      itemId: 1,
      title: null,
      thumbnailUrl: null,
      platform: 'BLOG',
      platformName: '블로그',
      savedAt: '2026-12-12T03:00:00Z',
      originalUrl: 'https://example.com/post',
      confirmed: true,
      bookmarked: false,
      memo: null,
      category: null,
      processStatus: 'FAILED',
      failReason: 'TEMPORARY',
      retry: 'AVAILABLE',
      linkOnly: false,
      reclassify: 'HIDDEN',
      reclassifyResult: null,
      ...patch,
    } satisfies z.input<typeof getItemSchema>);

  it.each([
    { retry: 'IN_PROGRESS', button: 'loading' },
    { retry: 'HIDDEN', button: null },
    { retry: 'WAIT_NEXT_DAY', button: 'disabled' },
    { retry: 'LIMIT_REACHED', button: 'disabled' },
    { retry: 'AVAILABLE', button: 'enabled' },
  ] as const)('$retry 이면 $button', ({ retry, button }) => {
    expect(detailStatusButton(detail({ retry }))).toBe(button);
  });

  it('정리 실패 저장물의 메모 자동 분류 중에는 [다시 정리하기] 대신 [분류 중]이다(#266)', () => {
    expect(
      detailStatusButton(detail({ reclassify: 'IN_PROGRESS', memo: '메모' })),
    ).toBe('classifying');
  });

  it('카테고리 있는 정리 실패를 다시 정리하는 중은 그대로 [다시 정리하기] 진행 중이다', () => {
    expect(
      detailStatusButton(
        detail({
          retry: 'IN_PROGRESS',
          category: { code: 'DESIGN', name: '디자인·아이디어' },
        }),
      ),
    ).toBe('loading');
  });
});

describe('shouldNotifyRetryFailure', () => {
  const failed = (status: number) =>
    ApiError.fromResponse(status, null, '/retry');

  it.each([
    {
      name: '연결 끊김',
      error: ApiError.fromNetwork(new TypeError('끊김'), '/retry'),
    },
    { name: '서버 오류', error: failed(500) },
  ])('$name 이면 화면이 그대로라 알린다', ({ error }) => {
    expect(shouldNotifyRetryFailure(error)).toBe(true);
  });

  it.each([404, 409, 429])(
    '%d 면 바뀐 화면이 결과라 알리지 않는다',
    (status) => {
      expect(shouldNotifyRetryFailure(failed(status))).toBe(false);
    },
  );
});

/** 확인이 필요한 정보 한 건. 제목은 "정보 {번호}" */
const attentionItem = (itemId: number, retry: RetryState = 'AVAILABLE') =>
  attentionItemSchema.parse({
    card: {
      itemId,
      cardType: 'B',
      title: `정보 ${itemId}`,
      thumbnailUrl: null,
      platform: 'OTHER',
      platformName: null,
      savedAt: '2026-12-27T03:00:00Z',
      memo: null,
      confirmed: false,
      bookmarked: false,
    },
    failReason: 'TEMPORARY',
    retry,
  });

describe('접히는 카드', () => {
  const cards = (...ids: number[]) =>
    ids.map((itemId) => attentionItem(itemId));
  const order = (shown: ReturnType<typeof withLeavingCards>) =>
    shown.map(({ item, leaving }) => [item.card.itemId, leaving]);

  it('빠진 카드를 원래 자리에 남기고, 그사이 나머지가 묶음째 빠져도 접던 카드는 이어서 접는다', () => {
    const first = nextLeavingCards(
      withLeavingCards(cards(1, 2, 3), []),
      cards(2, 3),
      'card',
    );
    expect(order(withLeavingCards(cards(2, 3), first))).toEqual([
      [1, 'card'],
      [2, null],
      [3, null],
    ]);

    const second = nextLeavingCards(
      withLeavingCards(cards(2, 3), first),
      [],
      'group',
    );
    expect(order(withLeavingCards([], second))).toEqual([
      [1, 'card'],
      [2, 'group'],
      [3, 'group'],
    ]);
  });

  it('접히던 카드가 목록에 다시 들어오면 접지 않는다', () => {
    const leaving = nextLeavingCards(
      withLeavingCards(cards(1, 2), []),
      cards(2),
      'card',
    );
    expect(
      nextLeavingCards(
        withLeavingCards(cards(2), leaving),
        cards(1, 2),
        'card',
      ),
    ).toEqual([]);
  });
});

describe('지켜보는 다시 정리', () => {
  /** 묶음의 첫 쪽만 받았다. `count` 는 이어 받지 않은 것까지 센 개수 — 받은 것보다 많으면 다음 쪽이 있다 */
  const list = (count: number, ...items: AttentionItem[]) => ({
    pages: [
      {
        counts: { retry: count, memo: 0 },
        items,
        nextCursor: items.length < count ? 'next' : null,
      },
    ],
  });
  const job = {
    itemIds: [1, 2],
    isAll: true,
    unseenCount: 0,
    doneCount: 0,
  };
  const retrying = [1, 2].map((id) => attentionItem(id, 'IN_PROGRESS'));

  it('새로 받은 목록에서 빠진 것을 정리된 것으로 세고, 남은 것은 다시 실패한 것으로 센다', () => {
    const [next] = advanceRetryJobs(
      [job],
      list(2, ...retrying),
      list(1, attentionItem(2)),
    );

    expect(isRetryJobSettled(next, list(1, attentionItem(2)), 0)).toBe(true);
    expect(retryOutcome([next])).toEqual({ done: 1, failed: 1, isAll: true });
  });

  it('하나라도 정리하는 중이면 끝난 것이 아니다', () => {
    expect(isRetryJobSettled(job, list(2, ...retrying), 0)).toBe(false);
  });

  it('새로 받기 전에 이미 빠진 것은 상세에서 해결한 것이라 세지 않는다', () => {
    const [next] = advanceRetryJobs(
      [job],
      list(1, attentionItem(2, 'IN_PROGRESS')),
      list(0),
    );

    expect(retryOutcome([next])).toEqual({ done: 1, failed: 0, isAll: true });
  });

  it('이어 받지 않은 것은 묶음 개수가 줄어든 만큼 정리된 것으로 세고, 다음 쪽이 남았으면 현황에 정리 중인 것이 없을 때 끝난다', () => {
    const after = list(4, attentionItem(2));
    const [next] = advanceRetryJobs(
      [{ ...job, unseenCount: 28 }],
      list(30, ...retrying),
      after,
    );

    expect(isRetryJobSettled(next, after, 5)).toBe(false);
    expect(isRetryJobSettled(next, after, 0)).toBe(true);
    expect(retryOutcome([next])).toEqual({ done: 26, failed: 4, isAll: true });
  });

  it.each([
    {
      name: '다시 실패했으면 다른 정보가 정리 중이어도 끝난다',
      retry: 'AVAILABLE',
      isSettled: true,
    },
    {
      name: '아직 정리 중이면 끝난 것이 아니다',
      retry: 'IN_PROGRESS',
      isSettled: false,
    },
  ] as const)(
    '이어 받지 않던 것이 마지막 쪽까지 다 보일 때 $name',
    ({ retry, isSettled }) => {
      const after = list(1, attentionItem(7, retry));
      const [next] = advanceRetryJobs(
        [{ ...job, unseenCount: 5 }],
        list(7, ...retrying),
        after,
      );

      expect(isRetryJobSettled(next, after, 3)).toBe(isSettled);
      expect(retryOutcome([next])).toEqual({ done: 6, failed: 1, isAll: true });
    },
  );

  it.each([
    { done: 1, failed: 0, isAll: false, message: '정보를 정리했어요.' },
    { done: 1, failed: 0, isAll: true, message: '정보 1개를 정리했어요.' },
    { done: 2, failed: 0, isAll: false, message: '정보 2개를 정리했어요.' },
    {
      done: 1200,
      failed: 0,
      isAll: true,
      message: '정보 1,200개를 정리했어요.',
    },
    {
      done: 2,
      failed: 1,
      isAll: true,
      message: '2개를 정리했어요. 1개는 정리하지 못했어요.',
    },
    { done: 0, failed: 3, isAll: true, message: '정보를 정리하지 못했어요.' },
  ])(
    '정리 $done 개 · 실패 $failed 개 · 전체 $isAll 면 "$message"',
    ({ message, ...outcome }) => {
      expect(retryOutcomeToast(outcome).message).toBe(message);
    },
  );

  // 한국 자정 10초 전
  const now = Date.parse('2026-12-31T14:59:50Z');
  const listOf = (retry: AttentionItem['retry']) =>
    list(1, attentionItem(1, retry));
  const conditions = {
    isSummaryPolled: false,
    isWatching: false,
    receivedAt: now,
    now,
  };

  it.each([
    { name: '기다리는 것이 없다', retry: 'AVAILABLE', ms: false },
    {
      name: '기다리는데 현황이 지켜보지 않는다',
      retry: 'IN_PROGRESS',
      ms: 5_000,
    },
    { name: '하루 한도로 실패했다', retry: 'WAIT_NEXT_DAY', ms: 11_000 },
    { name: '오늘 횟수를 다 썼다', retry: 'LIMIT_REACHED', ms: 11_000 },
  ] as const)('$name → 목록을 직접 다시 받는 간격 $ms', ({ retry, ms }) => {
    expect(retryPollInterval(listOf(retry), conditions)).toBe(ms);
  });

  it('어제 받은 것이면 자정을 넘겨 다시 그려도 바로 다시 받는다', () => {
    expect(
      retryPollInterval(listOf('LIMIT_REACHED'), {
        ...conditions,
        now: now + 10_500,
      }),
    ).toBe(1_000);
  });

  it('누른 것이 끝나기를 기다리면 목록이 옛 값이어도 다시 받고, 현황이 지켜보면 맡긴다', () => {
    const watching = { ...conditions, isWatching: true };
    expect(retryPollInterval(listOf('AVAILABLE'), watching)).toBe(5_000);
    expect(
      retryPollInterval(listOf('AVAILABLE'), {
        ...watching,
        isSummaryPolled: true,
      }),
    ).toBe(false);
  });
});

describe('retryRemainingLabel', () => {
  const resetAt = '2026-12-12T15:00:00Z';

  it('오늘 남은 다시 정리 횟수를 센다', () => {
    expect(retryRemainingLabel({ used: 1, limit: 5, resetAt })).toBe(
      '오늘 4회 남음',
    );
  });

  it('쓴 횟수가 한도를 넘어도 0회로 보인다', () => {
    expect(retryRemainingLabel({ used: 6, limit: 5, resetAt })).toBe(
      '오늘 0회 남음',
    );
  });
});

describe('collectionItemNavigation', () => {
  it('진입한 목록의 주소와 조회 기록 값을 반환한다', () => {
    expect(collectionItemNavigation('unconfirmed', null)).toEqual({
      backHref: ROUTES.collectionUnconfirmed,
      entryPath: 'COLLECTION',
      messageId: null,
    });
    expect(collectionItemNavigation('dashboard', null)).toEqual({
      backHref: ROUTES.collection,
      entryPath: 'DASHBOARD',
      messageId: null,
    });
    expect(collectionItemNavigation('duplicate', null)).toEqual({
      backHref: ROUTES.collection,
      entryPath: 'DUPLICATE',
      messageId: null,
    });
  });

  it('채팅에서 열면 채팅으로 돌아가고 어느 답변인지 함께 준다', () => {
    expect(collectionItemNavigation('chat', '7')).toEqual({
      backHref: ROUTES.chat,
      entryPath: 'CHAT',
      messageId: 7,
    });
  });

  it('답변 번호가 번호가 아니거나 채팅에서 열지 않았으면 버린다', () => {
    expect(collectionItemNavigation('chat', 'abc').messageId).toBeNull();
    expect(collectionItemNavigation('chat', null).messageId).toBeNull();
    expect(collectionItemNavigation('all', '7').messageId).toBeNull();
  });

  it.each([
    { from: 'https://example.com' },
    { from: ['dashboard', 'all'] },
    { from: undefined },
  ])(
    '알 수 없거나 모호한 진입 값 대신 전체 목록으로 돌아간다 ($from)',
    ({ from }) => {
      expect(collectionItemNavigation(from, null)).toEqual({
        backHref: ROUTES.collectionAll,
        entryPath: 'COLLECTION',
        messageId: null,
      });
    },
  );
});

describe('parseItemId', () => {
  it('양의 정수 번호를 숫자로 바꾼다', () => {
    expect(parseItemId('42')).toBe(42);
  });

  it.each(['0', '007', '-1', '1.5', '1e3', 'abc', '', '9007199254740993'])(
    '저장물 번호가 아니면 null 이다 (%s)',
    (segment) => {
      expect(parseItemId(segment)).toBeNull();
    },
  );
});

describe('embedTarget', () => {
  it.each([
    [
      'https://x.com/checkout/status/1865432109876543210',
      '1865432109876543210',
    ],
    ['https://twitter.com/checkout/status/123?s=20', '123'],
    ['https://mobile.twitter.com/checkout/status/123/photo/1', '123'],
    ['https://x.com/i/web/status/456', '456'],
  ])('X 게시물 %s 는 게시물 번호로 임베드한다', (url, postId) => {
    expect(embedTarget(url)).toEqual({ kind: 'X', source: postId });
  });

  it.each([
    ['https://www.instagram.com/p/C1a2B3c4D5e/', 'p/C1a2B3c4D5e'],
    ['https://instagram.com/reel/C9z8Y7x6W5v?igsh=abc', 'reel/C9z8Y7x6W5v'],
    ['https://www.instagram.com/checkout.app/p/C1a2B3c4D5e/', 'p/C1a2B3c4D5e'],
  ])('인스타그램 게시물 · 릴스 %s 는 게시물 주소로 임베드한다', (url, path) => {
    expect(embedTarget(url)).toEqual({
      kind: 'INSTAGRAM',
      source: `https://www.instagram.com/${path}/`,
    });
  });

  it.each([
    'https://x.com/checkout',
    'https://x.com/home',
    'https://x.com/checkout/status/abc',
    'https://www.instagram.com/checkout.app/',
    'https://www.instagram.com/stories/checkout.app/3456789/',
    'https://www.instagram.com/explore/tags/design/',
    'https://example.com/p/C1a2B3c4D5e/',
    'https://x.com.example.com/checkout/status/123',
    'javascript:alert(1)//x.com/a/status/1',
    '잘못된 주소',
  ])('게시물이 아닌 주소 %s 는 임베드하지 않는다', (url) => {
    expect(embedTarget(url)).toBeNull();
  });
});

describe('canEditItem', () => {
  it('정리 완료 · 정리 실패만 메모 · 카테고리를 고칠 수 있다', () => {
    expect(canEditItem({ processStatus: 'DONE' })).toBe(true);
    expect(canEditItem({ processStatus: 'FAILED' })).toBe(true);
    expect(canEditItem({ processStatus: 'PENDING' })).toBe(false);
    expect(canEditItem({ processStatus: 'PROCESSING' })).toBe(false);
  });
});

describe('memoChange', () => {
  it('앞뒤 공백을 빼고 저장된 메모와 같으면 보내지 않는다', () => {
    expect(memoChange('주말에 갈 곳', '  주말에 갈 곳 ')).toBe('none');
    expect(memoChange(null, '   ')).toBe('none');
  });

  it('바뀌었으면 저장, 비우거나 공백만 남기면 지우기', () => {
    expect(memoChange(null, '새 메모')).toBe('save');
    expect(memoChange('주말에 갈 곳', '주말에 갈 곳 두 군데')).toBe('save');
    expect(memoChange('주말에 갈 곳', '')).toBe('delete');
    expect(memoChange('주말에 갈 곳', '  ')).toBe('delete');
  });
});

describe('isStoppedByConsent', () => {
  it('동의를 철회한 동안 정리 전 저장물만 막는다', () => {
    expect(isStoppedByConsent({ processStatus: 'PENDING' }, true)).toBe(true);
    expect(isStoppedByConsent({ processStatus: 'PENDING' }, false)).toBe(false);
    expect(isStoppedByConsent({ processStatus: 'FAILED' }, true)).toBe(false);
    expect(isStoppedByConsent({ processStatus: 'DONE' }, true)).toBe(false);
  });

  it('철회 전에 정리 중이던 저장물을 서버가 정리 중으로 줘도 막는다 — 철회 중에는 정리가 돌지 않는다', () => {
    expect(isStoppedByConsent({ processStatus: 'PROCESSING' }, true)).toBe(
      true,
    );
    expect(isStoppedByConsent({ processStatus: 'PROCESSING' }, false)).toBe(
      false,
    );
  });
});

describe('detailLeaveReason', () => {
  const missing = new ApiError({
    kind: 'http',
    message: '없음',
    url: '/api/v1/items/7',
    status: 404,
    code: 'ITEM_NOT_FOUND',
  });

  it('요청 중 하나라도 404 면 없는 저장물 — 동의를 철회해 막힌 저장물이어도 없는 것이 앞선다', () => {
    expect(
      detailLeaveReason([null, missing], { processStatus: 'DONE' }, false),
    ).toBe('not-found');
    expect(
      detailLeaveReason([missing], { processStatus: 'PENDING' }, true),
    ).toBe('not-found');
  });

  it('동의 철회로 막힌 저장물은 없는 저장물로 알리지 않는다', () => {
    expect(detailLeaveReason([null], { processStatus: 'PENDING' }, true)).toBe(
      'stopped-by-consent',
    );
  });

  it('404 가 아닌 실패 · 막히지 않은 저장물은 떠나지 않는다', () => {
    const serverError = new ApiError({
      kind: 'http',
      message: '실패',
      url: '/api/v1/items/7',
      status: 500,
      code: null,
    });
    expect(
      detailLeaveReason([serverError], { processStatus: 'DONE' }, true),
    ).toBeNull();
  });
});

describe('detailBadge', () => {
  it('정리 전 · 정리 중이면 확인 여부와 상관없이 그 상태 칩을 보인다(시안 4056:22757 · 4056:22833)', () => {
    expect(detailBadge({ processStatus: 'PENDING' }, false)).toBe('PENDING');
    expect(detailBadge({ processStatus: 'PROCESSING' }, false)).toBe(
      'PROCESSING',
    );
    expect(detailBadge({ processStatus: 'PROCESSING' }, true)).toBe(
      'PROCESSING',
    );
  });

  it('정리 완료 · 실패는 확인하지 않았을 때만 미확인을 보인다', () => {
    expect(detailBadge({ processStatus: 'DONE' }, false)).toBe('UNCONFIRMED');
    expect(detailBadge({ processStatus: 'FAILED' }, false)).toBe('UNCONFIRMED');
    expect(detailBadge({ processStatus: 'DONE' }, true)).toBeNull();
  });
});

describe('isDetailInProgress', () => {
  const detail = (patch: Partial<z.input<typeof getItemSchema>>) =>
    getItemSchema.parse({
      itemId: 1,
      title: null,
      thumbnailUrl: null,
      platform: 'BLOG',
      platformName: '블로그',
      savedAt: '2026-12-12T03:00:00Z',
      originalUrl: 'https://example.com/post',
      confirmed: false,
      bookmarked: false,
      memo: null,
      category: null,
      processStatus: 'DONE',
      failReason: null,
      retry: 'HIDDEN',
      linkOnly: false,
      reclassify: 'HIDDEN',
      reclassifyResult: null,
      ...patch,
    } satisfies z.input<typeof getItemSchema>);

  it.each(['PENDING', 'PROCESSING'] as const)(
    '%s 면 정리가 끝날 때까지 다시 받는다(#269)',
    (processStatus) => {
      expect(
        isDetailInProgress(detail({ processStatus, reclassify: 'NOT_READY' })),
      ).toBe(true);
    },
  );

  it('재분류 중 · 다시 정리 중이면 다시 받는다', () => {
    expect(isDetailInProgress(detail({ reclassify: 'IN_PROGRESS' }))).toBe(
      true,
    );
    expect(
      isDetailInProgress(
        detail({
          processStatus: 'FAILED',
          failReason: 'TEMPORARY',
          retry: 'IN_PROGRESS',
        }),
      ),
    ).toBe(true);
  });

  it('정리가 끝나고 진행 중인 일이 없으면 다시 받지 않는다', () => {
    expect(isDetailInProgress(detail({}))).toBe(false);
    expect(
      isDetailInProgress(
        detail({
          processStatus: 'FAILED',
          failReason: 'TEMPORARY',
          retry: 'AVAILABLE',
        }),
      ),
    ).toBe(false);
  });
});

describe('대시보드 다시 받기', () => {
  const summary = (patch: Partial<z.input<typeof getItemSummarySchema>>) =>
    getItemSummarySchema.parse({
      unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
      total: { count: 3 },
      bookmarked: { count: 1 },
      recent: [],
      categories: [
        { code: 'PLACE', name: '맛집·장소', count: 2, thumbnailUrl: null },
        { code: 'ETC', name: '기타', count: 0, thumbnailUrl: null },
      ],
      attentionCount: 1,
      inProgressCount: 1,
      ...patch,
    } satisfies z.input<typeof getItemSummarySchema>);

  it.each([
    { name: '정리 중인 것이 있으면 5초', inProgressCount: 1, interval: 5_000 },
    { name: '없으면 받지 않는다', inProgressCount: 0, interval: false },
  ])('$name', ({ inProgressCount, interval }) => {
    expect(summaryPollInterval(summary({ inProgressCount }), false)).toBe(
      interval,
    );
  });

  it('정리 중인 개수에서 빠지는 카드(자동 재시도를 기다림)가 목록에 있으면 개수가 0이거나 현황을 받지 못했어도 받는다', () => {
    expect(
      summaryPollInterval(summary({ inProgressCount: 0 }), false, true),
    ).toBe(5_000);
    expect(summaryPollInterval(undefined, false, true)).toBe(5_000);
  });

  it('외부 AI 전송 동의를 철회한 동안에는 정리 중인 것이 있어도 받지 않는다', () => {
    expect(summaryPollInterval(summary({ inProgressCount: 1 }), true)).toBe(
      false,
    );
    expect(
      summaryPollInterval(summary({ inProgressCount: 0 }), true, true),
    ).toBe(false);
  });

  it.each([
    { name: '정리 중인 개수', patch: { inProgressCount: 0 } },
    { name: '확인이 필요한 개수', patch: { attentionCount: 2 } },
    {
      name: '카테고리별 개수',
      patch: {
        categories: [
          { code: 'PLACE', name: '맛집·장소', count: 1, thumbnailUrl: null },
          { code: 'ETC', name: '기타', count: 1, thumbnailUrl: null },
        ],
      },
    },
  ])('$name 가 바뀌면 정리 결과가 달라진 것이다', ({ patch }) => {
    expect(hasOrganizingChange(summary({}), summary(patch))).toBe(true);
  });

  it('북마크 개수나 썸네일만 바뀐 것은 정리 결과가 아니다', () => {
    const after = summary({
      bookmarked: { count: 2 },
      categories: [
        {
          code: 'PLACE',
          name: '맛집·장소',
          count: 2,
          thumbnailUrl: 'https://example.com/new.png',
        },
        { code: 'ETC', name: '기타', count: 0, thumbnailUrl: null },
      ],
    });

    expect(hasOrganizingChange(summary({}), after)).toBe(false);
  });

  it('처음 받은 현황은 견줄 것이 없어 달라진 것으로 보지 않는다', () => {
    expect(hasOrganizingChange(undefined, summary({}))).toBe(false);
  });
});

describe('목록에서 고른 것을 주소에 담기', () => {
  it.each([
    {
      name: '아무것도 고르지 않음',
      view: { categoryCode: null, itemType: null, isUnconfirmedOnly: false },
      href: '/collection/all',
    },
    {
      name: '모두 고름',
      view: {
        categoryCode: 'WORK_STUDY',
        itemType: 'IMAGE',
        isUnconfirmedOnly: true,
      },
      href: '/collection/all?category=WORK_STUDY&type=IMAGE&unconfirmed=true',
    },
  ] as const)('$name — 담은 주소를 다시 읽으면 그대로다', ({ view, href }) => {
    expect(listViewHref('ALL', view)).toBe(href);
    expect(
      toListView(new URL(href, 'https://example.com').searchParams),
    ).toEqual(view);
  });

  it('쿼리 개수를 세지 못하는 iOS 16 에서도 고른 것이 없으면 물음표를 붙이지 않는다', () => {
    vi.spyOn(URLSearchParams.prototype, 'size', 'get').mockReturnValue(
      // @ts-expect-error -- iOS 17 전에는 이 값이 없다
      undefined,
    );

    const href = listViewHref('ALL', {
      categoryCode: null,
      itemType: null,
      isUnconfirmedOnly: false,
    });
    vi.restoreAllMocks();

    expect(href).toBe('/collection/all');
  });

  it('북마크 목록은 북마크 주소에 담는다', () => {
    expect(
      listViewHref('BOOKMARKED', {
        categoryCode: null,
        itemType: null,
        isUnconfirmedOnly: true,
      }),
    ).toBe('/collection/bookmarked?unconfirmed=true');
  });

  it('모르는 탭 값은 고르지 않은 것으로 본다', () => {
    expect(toListView(new URLSearchParams('type=VIDEO'))).toMatchObject({
      itemType: null,
    });
  });
});

describe('firstItemType', () => {
  it.each([
    { name: '둘 다 있음', link: 3, image: 2, first: 'LINK' },
    { name: '이미지만 있음', link: 0, image: 2, first: 'IMAGE' },
    { name: '둘 다 없음', link: 0, image: 0, first: 'LINK' },
  ])('$name — $first 를 먼저 연다', ({ link, image, first }) => {
    expect(firstItemType({ link, image, unconfirmed: 0 })).toBe(first);
  });

  it('아직 개수를 모르면 링크다', () => {
    expect(firstItemType(null)).toBe('LINK');
  });
});

describe('hasStoppedNotice', () => {
  it.each([
    {
      name: '전체 목록은 멈춘 것이 다른 탭에만 있어도 안내한다',
      kind: 'ALL',
      categoryCode: null,
      inProgressCount: 1,
      hasOrganizingCard: false,
      expected: true,
    },
    {
      name: '전체 목록에 멈춘 것이 하나도 없으면 안내하지 않는다',
      kind: 'ALL',
      categoryCode: null,
      inProgressCount: 0,
      hasOrganizingCard: false,
      expected: false,
    },
    {
      name: '북마크 목록은 그 안에 멈춘 것이 있으면 안내한다',
      kind: 'BOOKMARKED',
      categoryCode: null,
      inProgressCount: 1,
      hasOrganizingCard: true,
      expected: true,
    },
    {
      name: '북마크하지 않은 것만 멈췄으면 북마크 목록에는 안내하지 않는다',
      kind: 'BOOKMARKED',
      categoryCode: null,
      inProgressCount: 1,
      hasOrganizingCard: false,
      expected: false,
    },
    {
      name: '카테고리 목록에는 안내하지 않는다',
      kind: 'ALL',
      categoryCode: 'PLACE',
      inProgressCount: 1,
      hasOrganizingCard: false,
      expected: false,
    },
  ] as const)(
    '$name',
    ({ kind, categoryCode, inProgressCount, hasOrganizingCard, expected }) => {
      expect(
        hasStoppedNotice(
          kind,
          categoryCode,
          inProgressCount,
          hasOrganizingCard,
        ),
      ).toBe(expected);
    },
  );
});

describe('isLoadFailure', () => {
  const error = ApiError.fromNetwork(new TypeError('연결 끊김'), '/items');

  it.each([
    { name: '받지 못했다', data: undefined, error, expected: true },
    {
      name: '받아 둔 것이 있는데 다시 받다 실패했다',
      data: {},
      error,
      expected: false,
    },
    { name: '받는 중이다', data: undefined, error: null, expected: false },
    {
      name: '로그인이 끝나 로그인 화면으로 옮기는 중이다',
      data: undefined,
      error: new SessionExpiredError(error),
      expected: false,
    },
  ])('$name → $expected', ({ data, error: failure, expected }) => {
    expect(isLoadFailure({ data, error: failure })).toBe(expected);
  });
});
