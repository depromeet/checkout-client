// 잡으려는 실패: 가져오기 흐름(저장 → 정리 상태 5초 확인 → 정리 완료로 빠짐, 이미 저장한 링크, 하루 한도)을
// 쿼리 훅이 실제 api 클라이언트를 지나며 목록 · 한도 캐시에 잘못 반영하는 것.
// 서버 계약(봉투 · 201/200 · 에러 코드 · 쉼표로 잇는 ids)이 위험이라 네트워크 층(fetch)을 흉내 낸다 (C-35)
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type ImportCard,
  importCardSchema,
} from '@/features/import/api/import-card.schema';
import {
  STATUS_POLL_INTERVAL_MS,
  useImportItems,
  useImportLimits,
  useImportStatusPolling,
  useSaveItem,
} from '@/features/import/import-queries';
import { pollingItemIds, toSaveErrorKind } from '@/features/import/utils';
import { createQueryWrapper } from '@/test-utils/query-wrapper';
import { buildFromSchema } from '@/test-utils/schema-data';

// ── 테스트 데이터 · 가짜 서버 ─────────────────────────
// 경로는 스펙 `be/api-import.md` 를 보고 따로 적는다(`IMPORT_API` 를 쓰지 않음) — 웹 쪽 경로 오타를 잡으려고

const RESET_AT = '2026-12-12T15:00:00Z';

function buildCard(overrides: Partial<ImportCard> = {}) {
  return buildFromSchema(
    importCardSchema,
    {
      itemId: 1,
      originalUrl: 'https://example.com/a',
      title: null,
      platform: 'OTHER',
      platformName: 'example',
      chip: 'PENDING',
      failReason: null,
      retryable: false,
      memoNeeded: false,
      reclassifying: false,
      requestedAt: '2026-12-12T03:00:00Z',
      savedAt: '2026-12-12T03:00:00Z',
    },
    overrides,
  );
}

const limit = (used: number, max: number) => ({
  used,
  limit: max,
  resetAt: RESET_AT,
});

interface FakeImportState {
  all: ImportCard[];
  unclassified: ImportCard[];
  saveUsed: number;
  /** 다음 I-1 응답. 없으면 새로 저장(201) */
  nextSave: { status: number; body: unknown } | null;
  /** I-5 가 돌려줄 결과 */
  status: { items: ImportCard[]; completedItemIds: number[] };
  /** 받은 요청 `METHOD /경로?쿼리` */
  calls: string[];
}

function createFakeImportServer() {
  const state: FakeImportState = {
    all: [],
    unclassified: [],
    saveUsed: 0,
    nextSave: null,
    status: { items: [], completedItemIds: [] },
    calls: [],
  };
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status });

  async function fetch(input: RequestInfo | URL, init?: RequestInit) {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const method = init === undefined ? 'GET' : (init.method ?? 'GET');
    state.calls.push(`${method} ${url.pathname}${url.search}`);
    const route = `${method} ${url.pathname}`;

    if (route === 'GET /api/v1/import/items') {
      const filter = url.searchParams.get('filter');
      const items = filter === 'UNCLASSIFIED' ? state.unclassified : state.all;
      return json(200, { data: { items, nextCursor: null } });
    }
    if (route === 'GET /api/v1/import/limits')
      return json(200, {
        data: {
          save: limit(state.saveUsed, 20),
          retry: limit(0, 5),
          reclassify: limit(0, 5),
        },
      });
    if (route === 'GET /api/v1/import/items/status')
      return json(200, { data: state.status });
    if (route === 'POST /api/v1/items') {
      const next = state.nextSave;
      state.nextSave = null;
      if (next !== null) return json(next.status, next.body);
      state.saveUsed += 1;
      const item = buildCard({ itemId: 100 });
      return json(201, {
        data: {
          alreadySaved: false,
          item,
          saveLimit: limit(state.saveUsed, 20),
        },
      });
    }
    return json(404, { code: 'NOT_FOUND', message: route });
  }

  return { state, fetch };
}

let fake = createFakeImportServer();

// ── 화면이 쓰는 방식 그대로 훅을 묶는다 ─────────────────────

/** 화면이 정리 완료 토스트를 띄우는 자리 */
const onCompleted = vi.fn<(itemIds: number[]) => void>();

function useImportFlow() {
  const all = useImportItems('ALL');
  const unclassified = useImportItems('UNCLASSIFIED');
  const cards = all.data ? all.data.pages.flatMap((page) => page.items) : [];
  useImportStatusPolling(pollingItemIds(cards), onCompleted);
  return {
    all,
    unclassified,
    cards,
    limits: useImportLimits(),
    save: useSaveItem(),
  };
}

async function renderLoadedImport() {
  const view = renderHook(useImportFlow, {
    wrapper: createQueryWrapper().wrapper,
  });
  await waitFor(() => {
    expect(view.result.current.all.isSuccess).toBe(true);
    expect(view.result.current.limits.isSuccess).toBe(true);
  });
  return view;
}

const count = (prefix: string) =>
  fake.state.calls.filter((call) => call.startsWith(prefix)).length;

const ids = (cards: ImportCard[]) => cards.map((card) => card.itemId);

type Flow = ReturnType<typeof useImportFlow>;

const savedToday = (flow: Flow) =>
  flow.limits.data === undefined ? null : flow.limits.data.save.used;

const unclassifiedCards = (flow: Flow) =>
  flow.unclassified.data === undefined
    ? []
    : flow.unclassified.data.pages.flatMap((page) => page.items);

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fake = createFakeImportServer();
  onCompleted.mockReset();
  vi.stubGlobal('fetch', ((input, init) =>
    fake.fetch(input, init)) satisfies typeof fetch);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('가져오기 쿼리 훅', () => {
  it('새로 저장하면 전체 목록 맨 위에 붙고 오늘 저장 개수가 는다', async () => {
    fake.state.all = [buildCard({ itemId: 1, chip: 'FAILED' })];
    const { result } = await renderLoadedImport();

    act(() =>
      result.current.save.mutate({ url: 'https://example.com/b', memo: '' }),
    );
    await waitFor(() => expect(ids(result.current.cards)).toEqual([100, 1]));
    expect(savedToday(result.current)).toBe(1);
  });

  it('이미 저장한 링크는 목록을 바꾸지 않고 기존 카드를 돌려준다', async () => {
    fake.state.all = [buildCard({ itemId: 1, chip: 'FAILED' })];
    fake.state.nextSave = {
      status: 200,
      body: {
        data: {
          alreadySaved: true,
          item: buildCard({ itemId: 12, chip: null, title: '주간 회고 양식' }),
          saveLimit: limit(0, 20),
        },
      },
    };
    const { result } = await renderLoadedImport();

    act(() =>
      result.current.save.mutate({ url: 'https://example.com/c', memo: '' }),
    );
    await waitFor(() => expect(result.current.save.isSuccess).toBe(true));
    expect(result.current.save.data).toMatchObject({
      alreadySaved: true,
      item: { itemId: 12 },
    });
    expect(ids(result.current.cards)).toEqual([1]);
  });

  it('하루 한도를 넘으면 한도 초과로 나누고 한도를 다시 받는다', async () => {
    const { result } = await renderLoadedImport();
    expect(count('GET /api/v1/import/limits')).toBe(1);

    fake.state.saveUsed = 20;
    fake.state.nextSave = {
      status: 429,
      body: { code: 'ITEM_SAVE_LIMIT_EXCEEDED', message: '한도 초과' },
    };
    act(() =>
      result.current.save.mutate({ url: 'https://example.com/d', memo: '' }),
    );
    await waitFor(() => expect(result.current.save.isError).toBe(true));
    expect(toSaveErrorKind(result.current.save.error)).toBe('limitExceeded');
    await waitFor(() => expect(savedToday(result.current)).toBe(20));
    expect(count('GET /api/v1/import/limits')).toBe(2);
  });

  it('정리 전 · 정리 중 카드만 쉼표로 이어 5초마다 확인하고, 바뀐 카드는 바꿔 끼우고 끝난 카드는 뺀다', async () => {
    fake.state.all = [
      buildCard({ itemId: 1, chip: 'PENDING' }),
      buildCard({ itemId: 2, chip: 'PROCESSING' }),
      buildCard({ itemId: 3, chip: 'FAILED', failReason: 'ACCESS_DENIED' }),
    ];
    fake.state.status = {
      items: [buildCard({ itemId: 1, chip: 'PROCESSING' })],
      completedItemIds: [],
    };
    const { result } = await renderLoadedImport();

    await waitFor(() =>
      expect(result.current.cards.map((card) => card.chip)).toEqual([
        'PROCESSING',
        'PROCESSING',
        'FAILED',
      ]),
    );
    expect(fake.state.calls).toContain(
      `GET /api/v1/import/items/status?ids=${encodeURIComponent('1,2')}`,
    );
    expect(onCompleted).not.toHaveBeenCalled();

    fake.state.status = { items: [], completedItemIds: [1, 2] };
    await act(() => vi.advanceTimersByTimeAsync(STATUS_POLL_INTERVAL_MS));
    await waitFor(() => expect(ids(result.current.cards)).toEqual([3]));
    expect(onCompleted).toHaveBeenCalledTimes(1);
    expect(onCompleted).toHaveBeenCalledWith([1, 2]);
  });

  it('확인할 카드가 없으면 정리 상태를 부르지 않는다', async () => {
    fake.state.all = [buildCard({ itemId: 3, chip: 'FAILED' })];
    await renderLoadedImport();

    await act(() => vi.advanceTimersByTimeAsync(STATUS_POLL_INTERVAL_MS * 2));
    expect(count('GET /api/v1/import/items/status')).toBe(0);
  });

  it('정리가 끝나 칩이 없어진 카드가 있으면 미분류 목록을 다시 받는다', async () => {
    fake.state.all = [buildCard({ itemId: 1, chip: 'PROCESSING' })];
    fake.state.status = {
      items: [buildCard({ itemId: 1, chip: 'PROCESSING' })],
      completedItemIds: [],
    };
    const { result } = await renderLoadedImport();
    await waitFor(() => {
      expect(result.current.unclassified.isSuccess).toBe(true);
      expect(count('GET /api/v1/import/items/status')).toBe(1);
    });
    expect(unclassifiedCards(result.current)).toEqual([]);

    fake.state.status = {
      items: [buildCard({ itemId: 1, chip: null })],
      completedItemIds: [],
    };
    fake.state.unclassified = [buildCard({ itemId: 1, chip: null })];
    await act(() => vi.advanceTimersByTimeAsync(STATUS_POLL_INTERVAL_MS));
    await waitFor(() =>
      expect(ids(unclassifiedCards(result.current))).toEqual([1]),
    );
  });
});
