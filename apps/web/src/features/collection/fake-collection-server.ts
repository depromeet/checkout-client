import type {
  Category,
  ItemCard,
} from '@/features/collection/api/collection-item.schema';
import type { ItemDetail } from '@/features/collection/api/get-item.schema';

// 테스트용 가짜 컬렉션 서버 — 서버 `be/api-collection.md` S-1 ~ S-3 · S-5 ~ S-8 · S-11 만 흉내 낸다.
// 경로는 스펙 문서를 보고 따로 적는다(`COLLECTION_API` 를 쓰지 않음) — 웹 쪽 경로 오타를 잡으려고.
// `fetch` 자리에 넣으면 실제 `@/lib/api` 클라이언트(봉투 · 204 · 에러 코드 해석)를 그대로 지난다.

export interface FakeCollectionState {
  /** 이 회원의 저장물. 컬렉션 목록 · 현황에는 정리 완료(DONE)만 들어간다 (spec 2절) */
  items: ItemDetail[];
  /** 앞에서부터 이만큼의 S-5 요청은 응답 없이 끊긴다 */
  failBookmarks: number;
  /** 이 순번(1부터)의 S-5 요청은 응답 없이 끊긴다 — 연달아 누른 요청 중 몇 번째만 실패시키려고 */
  failBookmarkCalls: number[];
  /** 한꺼번에 받고 있던 S-5 요청 수의 최댓값 — 같은 저장물의 요청은 하나씩 와야 한다 (S-5) */
  maxBookmarksInFlight: number;
  /** 받은 요청 `METHOD /경로` */
  calls: string[];
  /** 받은 조회 기록(S-11) `저장물 id 들어온 곳` */
  views: string[];
}

const MEMO_MAX_LENGTH = 200;
const DEFAULT_PAGE_SIZE = 20;

const CATEGORIES: Category[] = [
  { code: 'PLACE', name: '맛집·장소' },
  { code: 'SHOPPING', name: '제품·쇼핑' },
  { code: 'LIFESTYLE', name: '레시피·생활' },
  { code: 'WORK_STUDY', name: '업무·학습' },
  { code: 'CONTENT', name: '콘텐츠·아티클' },
  { code: 'DESIGN', name: '디자인·아이디어' },
  { code: 'BENEFIT', name: '쿠폰·티켓·기프티콘' },
  { code: 'ETC', name: '기타' },
];

function json(status: number, body: unknown) {
  return new Response(body === null ? null : JSON.stringify(body), { status });
}

function error(status: number, code: string) {
  return json(status, { code, message: code });
}

function toCard(item: ItemDetail): ItemCard {
  const cardType =
    item.title === null ? 'C' : item.thumbnailUrl === null ? 'B' : 'A';
  return {
    itemId: item.itemId,
    cardType,
    title: item.title,
    thumbnailUrl: item.thumbnailUrl,
    platform: item.platform,
    platformName: item.platformName,
    savedAt: item.savedAt,
    memo: item.memo,
    confirmed: item.confirmed,
    bookmarked: item.bookmarked,
  };
}

const isObject = (body: unknown): body is object =>
  typeof body === 'object' && body !== null;

const isProcessing = (item: ItemDetail) =>
  item.processStatus === 'PENDING' || item.processStatus === 'PROCESSING';

export function createFakeCollectionServer(
  initial: Partial<FakeCollectionState> = {},
) {
  const state: FakeCollectionState = {
    items: [],
    failBookmarks: 0,
    failBookmarkCalls: [],
    maxBookmarksInFlight: 0,
    calls: [],
    views: [],
    ...initial,
  };
  /** 열려 있는 동안 모든 응답이 기다린다 — 응답 전 화면(낙관적 업데이트)을 보려고 */
  let gate: Promise<void> | null = null;
  let openGate = () => {};
  let bookmarksInFlight = 0;
  let bookmarkCalls = 0;

  /** 정리 완료만, 최근 저장순 */
  const collection = () =>
    state.items
      .filter((item) => item.processStatus === 'DONE')
      .toSorted((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));

  const findItem = (id: string | undefined) =>
    state.items.find((item) => item.itemId === Number(id));

  const setItem = (next: ItemDetail) => {
    state.items = state.items.map((item) =>
      item.itemId === next.itemId ? next : item,
    );
  };

  function getSummary() {
    const items = collection();
    const unconfirmed = items.filter((item) => !item.confirmed);
    const [lastUnconfirmed] = unconfirmed;
    return json(200, {
      data: {
        unconfirmed: {
          count: unconfirmed.length,
          lastSavedAt:
            lastUnconfirmed === undefined ? null : lastUnconfirmed.savedAt,
          thumbnailUrls: unconfirmed
            .slice(0, 2)
            .map((item) => item.thumbnailUrl),
        },
        total: { count: items.length },
        bookmarked: { count: items.filter((item) => item.bookmarked).length },
        recent: items.slice(0, 4).map(toCard),
      },
    });
  }

  function getItems(query: URLSearchParams) {
    const filter = query.get('filter') ?? 'ALL';
    const cursor = query.get('cursor');
    const size = Number(query.get('size') ?? DEFAULT_PAGE_SIZE);
    const matched = collection().filter((item) => {
      if (filter === 'UNCONFIRMED') return !item.confirmed;
      if (filter === 'BOOKMARKED') return item.bookmarked;
      return true;
    });
    const start = cursor === null ? 0 : Number(cursor);
    const end = start + size;
    return json(200, {
      data: {
        count: cursor === null ? matched.length : null,
        items: matched.slice(start, end).map(toCard),
        nextCursor: end < matched.length ? String(end) : null,
      },
    });
  }

  function getItem(id: string | undefined) {
    const item = findItem(id);
    if (item === undefined) return error(404, 'ITEM_NOT_FOUND');
    return json(200, { data: item });
  }

  function setBookmark(id: string | undefined, bookmarked: boolean) {
    bookmarkCalls += 1;
    if (state.failBookmarkCalls.includes(bookmarkCalls))
      throw new TypeError('Failed to fetch');
    if (state.failBookmarks > 0) {
      state.failBookmarks -= 1;
      throw new TypeError('Failed to fetch');
    }
    const item = findItem(id);
    if (item === undefined) return error(404, 'ITEM_NOT_FOUND');
    setItem({ ...item, bookmarked });
    return json(204, null);
  }

  function updateMemo(id: string | undefined, body: unknown) {
    if (!isObject(body) || !('memo' in body))
      return error(400, 'INVALID_INPUT');
    const { memo } = body;
    const item = findItem(id);
    if (item === undefined) return error(404, 'ITEM_NOT_FOUND');
    const trimmed = typeof memo === 'string' ? memo.trim() : '';
    if (trimmed.length > MEMO_MAX_LENGTH)
      return error(400, 'ITEM_MEMO_TOO_LONG');
    if (isProcessing(item)) return error(409, 'ITEM_MEMO_NOT_EDITABLE');
    const saved = trimmed === '' ? null : trimmed;
    setItem({ ...item, memo: saved });
    return json(200, { data: { memo: saved } });
  }

  function chooseCategory(id: string | undefined, body: unknown) {
    const code = isObject(body) && 'category' in body ? body.category : null;
    const category = CATEGORIES.find((item) => item.code === code);
    if (category === undefined) return error(400, 'INVALID_INPUT');
    const item = findItem(id);
    if (item === undefined) return error(404, 'ITEM_NOT_FOUND');
    if (isProcessing(item)) return error(409, 'ITEM_CATEGORY_NOT_EDITABLE');
    // 고르면 재분류 버튼이 사라지고 재분류 결과는 버린다 (S-7)
    setItem({
      ...item,
      category,
      reclassify: 'HIDDEN',
      reclassifyResult: null,
    });
    return json(200, { data: { category } });
  }

  function recordView(id: string | undefined, body: unknown) {
    if (!isObject(body) || !('entryPath' in body))
      return error(400, 'INVALID_INPUT');
    state.views.push(`${id} ${String(body.entryPath)}`);
    return json(204, null);
  }

  function handle(method: string, url: URL, body: unknown) {
    const path = url.pathname;
    state.calls.push(`${method} ${path}`);
    const item = /^\/api\/v1\/items\/(\d+)$/.exec(path);
    const bookmark = /^\/api\/v1\/items\/(\d+)\/bookmark$/.exec(path);
    const memo = /^\/api\/v1\/items\/(\d+)\/memo$/.exec(path);
    const category = /^\/api\/v1\/items\/(\d+)\/category$/.exec(path);
    const view = /^\/api\/v1\/items\/(\d+)\/view$/.exec(path);

    if (method === 'GET' && path === '/api/v1/items/summary')
      return getSummary();
    if (method === 'GET' && path === '/api/v1/items')
      return getItems(url.searchParams);
    if (method === 'GET' && item) return getItem(item[1]);
    if (method === 'POST' && bookmark) return setBookmark(bookmark[1], true);
    if (method === 'DELETE' && bookmark) return setBookmark(bookmark[1], false);
    if (method === 'POST' && memo) return updateMemo(memo[1], body);
    if (method === 'POST' && category) return chooseCategory(category[1], body);
    if (method === 'POST' && view) return recordView(view[1], body);
    if (method === 'GET' && path === '/api/v1/categories')
      return json(200, { data: { categories: CATEGORIES } });
    return error(404, 'NOT_FOUND');
  }

  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const rawBody = init === undefined ? undefined : init.body;
    const body: unknown =
      typeof rawBody === 'string' ? JSON.parse(rawBody) : undefined;
    const method = init === undefined ? 'GET' : (init.method ?? 'GET');
    const isBookmark = url.pathname.endsWith('/bookmark');
    if (isBookmark) {
      bookmarksInFlight += 1;
      state.maxBookmarksInFlight = Math.max(
        state.maxBookmarksInFlight,
        bookmarksInFlight,
      );
    }
    try {
      if (gate !== null) await gate;
      return handle(method, url, body);
    } finally {
      if (isBookmark) bookmarksInFlight -= 1;
    }
  };

  return {
    state,
    fetch,
    /** 응답을 붙잡는다. 돌려받은 함수를 부르면 놓아준다 */
    hold() {
      gate = new Promise((resolve) => {
        openGate = resolve;
      });
      return () => {
        gate = null;
        openGate();
      };
    },
  };
}
