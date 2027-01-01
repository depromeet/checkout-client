// 잡으려는 실패: 이미지만 있는데 빈 링크 탭을 먼저 여는 것, 직접 고른 탭을 바꿔 버리는 것,
// "미확인만 보기"를 켜면 탭 개수까지 바뀌거나, 미확인이 0개가 됐는데 켜진 채 빈 목록에 남는 것,
// 이미지만 있다가 링크를 담고 다시 들어왔는데 이미지 탭을 먼저 여는 것,
// 카테고리를 바꿨는데 앞에서 고른 탭이 남는 것, 한 탭을 받지 못한 실패가 다른 탭에 남거나 0개로 보이는 것,
// 한 번 실패한 목록이 다시 들어오거나 다른 탭을 보고 오거나 정리가 끝나도 실패 화면으로 남는 것,
// 마지막 북마크를 끄는 동안 위의 줄이 먼저 사라져 카드가 튀는 것, 끄다 실패했는데 "미확인만 보기"가 꺼져 있는 것,
// 자동으로 다시 정리하기를 기다리는 카드가 있는데 확인을 멈춰 끝나도 "정리 중"에 남는 것, 다른 화면에 다녀온 사이 정리가 끝났는데 "정리 중"에 남는 것(#508), 정리 중인 카드를 눌러도 알리지 않는 것, 담은 것이 없거나 북마크 목록인데 카테고리 선택이 보이는 것,
// 동의를 철회해 정리가 멈췄는데 안내하지 않거나 그 카드가 눌리는 것, 다시 동의했는데 안내가 남는 것(#449)
import { QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest';
import type { z } from 'zod';

import * as collectionApi from '@/features/collection/collection-api';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionItemsScreen } from '@/features/collection/components/CollectionItemsScreen';
import {
  type ListKind,
  type ListView,
  listViewHref,
  toListView,
} from '@/features/collection/utils';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
import {
  getItemsSchema,
  type ItemFilter,
  type ListConditions,
} from '@/lib/api/get-items.schema';
import { syncOpenedCollectionItem } from '@/lib/query/collection-cache';
import { makeQueryClient } from '@/lib/query/get-query-client';

// Next 라우터는 `history.replaceState` 로 바꾼 주소에 `useSearchParams` 를 맞춘다 — 주소가 바뀌면 다시 읽는 것만 흉내 낸다
const ADDRESS_CHANGED = 'address-changed';
vi.mock('next/navigation', async () => {
  const { useSyncExternalStore } = await import('react');
  const subscribe = (notify: () => void) => {
    window.addEventListener(ADDRESS_CHANGED, notify);
    return () => window.removeEventListener(ADDRESS_CHANGED, notify);
  };
  return {
    useRouter: () => ({}),
    useSearchParams: () =>
      new URLSearchParams(
        useSyncExternalStore(subscribe, () => window.location.search),
      ),
  };
});

// 실제 조회와 구독을 쓰고, 서버에 묻는 자리에서 답만 정한다
const getLists = vi.spyOn(collectionApi, 'getItems');
const getSummary = vi.spyOn(collectionApi, 'getItemSummary');
const setBookmark = vi.spyOn(collectionApi, 'setItemBookmark');

let replaceStateSpy: MockInstance<typeof window.history.replaceState>;

const noAnswer = () => new Promise<never>(() => {});
// 4xx 는 되풀이하지 않아 바로 실패로 끝난다
const failure = ApiError.fromResponse(400, null, '/items');

beforeEach(() => {
  // jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const replaceState = window.history.replaceState.bind(window.history);
  replaceStateSpy = vi
    .spyOn(window.history, 'replaceState')
    .mockImplementation((...args) => {
      replaceState(...args);
      window.dispatchEvent(new Event(ADDRESS_CHANGED));
    });
  // 받게 할 목록만 `respondLists` 로 정한다. 그 밖의 요청은 답이 오지 않는다
  for (const request of [getLists, getSummary, setBookmark])
    request.mockReset().mockImplementation(noAnswer);
});
afterEach(() => {
  replaceStateSpy.mockRestore();
});

type Page = z.input<typeof getItemsSchema>;
type Client = ReturnType<typeof makeQueryClient>;

const NOTHING_PICKED: ListView = {
  categoryCode: null,
  itemType: null,
  isUnconfirmedOnly: false,
};

const card = (
  itemId: number,
  input: Partial<Page['items'][number]> = {},
): Page['items'][number] => ({
  itemId,
  cardType: 'B',
  title: `정보 ${itemId}`,
  thumbnailUrl: null,
  platform: 'OTHER',
  platformName: '브런치',
  savedAt: '2026-12-27T03:00:00Z',
  memo: null,
  confirmed: true,
  bookmarked: false,
  itemType: 'LINK',
  originalUrl: 'https://example.com',
  category: { code: 'PLACE', name: '맛집·장소' },
  processStatus: 'DONE',
  ...input,
});

function seed(
  client: Client,
  filter: ItemFilter,
  conditions: ListConditions,
  page: Pick<Page, 'count' | 'counts' | 'items'>,
) {
  client.setQueryData(collectionQueries.list(filter, conditions).queryKey, {
    pages: [getItemsSchema.parse({ ...page, nextCursor: null })],
    pageParams: [null],
  });
}

/** 고른 것을 담은 주소로 들어온다 */
function renderScreen(
  client: Client,
  {
    kind = 'ALL',
    view = NOTHING_PICKED,
  }: { kind?: ListKind; view?: ListView } = {},
) {
  window.history.replaceState(null, '', listViewHref(kind, view));
  render(
    <QueryClientProvider client={client}>
      <CollectionItemsScreen kind={kind} />
    </QueryClientProvider>,
  );
}
/** 지금 주소에 담긴 것 */
const pickedView = () =>
  toListView(new URLSearchParams(window.location.search));

function clientWithSummary(total = 3, inProgressCount = 0) {
  const client = makeQueryClient();
  client.setQueryData(
    collectionQueries.summary().queryKey,
    getItemSummarySchema.parse({
      unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
      total: { count: total },
      bookmarked: { count: 0 },
      recent: [],
      categories: [
        { code: 'PLACE', name: '맛집·장소', count: 2, thumbnailUrl: null },
        { code: 'ETC', name: '기타', count: 1, thumbnailUrl: null },
      ],
      attentionCount: 0,
      inProgressCount,
    }),
  );
  return client;
}

/** 목록 요청에 조건마다 답한다. null 이면 실패다 */
function respondLists(
  answer: (
    conditions: ListConditions,
  ) => Pick<Page, 'count' | 'counts' | 'items'> | null,
) {
  getLists.mockImplementation(async ({ conditions }) => {
    const page = answer(conditions);
    if (page === null) throw failure;
    return getItemsSchema.parse({ ...page, nextCursor: null });
  });
}

const titles = () =>
  within(screen.getByRole('list'))
    .getAllByText(/^정보 \d+$/)
    .map((title) => title.textContent);
const unconfirmedToggle = () =>
  screen.getByRole('button', { name: '미확인만 보기' });

describe('먼저 여는 탭', () => {
  const counts = { link: 0, image: 2, unconfirmed: 0 };

  function clientWithImagesOnly() {
    const client = clientWithSummary(2);
    seed(client, 'ALL', { itemType: 'LINK' }, { count: 0, counts, items: [] });
    seed(
      client,
      'ALL',
      { itemType: 'IMAGE' },
      { count: 2, counts, items: [card(1), card(2)] },
    );
    return client;
  }

  it('이미지만 있으면 이미지 탭을 먼저 연다', () => {
    renderScreen(clientWithImagesOnly());

    expect(screen.getByRole('tab', { name: '이미지 2' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(titles()).toEqual(['정보 1', '정보 2']);
  });

  it('링크 탭을 직접 누르면 비었어도 그 탭을 보이고, "N개"와 "미확인만 보기"는 숨긴다', async () => {
    renderScreen(clientWithImagesOnly());

    await userEvent.click(screen.getByRole('tab', { name: '링크 0' }));

    expect(screen.getByText('아직 담은 링크가 없어요.')).toBeVisible();
    expect(screen.getByRole('tab', { name: '이미지 2' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '미확인만 보기' }),
    ).not.toBeInTheDocument();
  });

  it('이미지만 있다가 링크를 담고 다시 들어오면 링크 탭부터 연다', async () => {
    const client = clientWithImagesOnly();
    renderScreen(client);
    cleanup();
    respondLists(({ itemType }) =>
      itemType === 'LINK'
        ? { count: 1, counts: { ...counts, link: 1 }, items: [card(3)] }
        : null,
    );

    await act(() =>
      client.invalidateQueries({ queryKey: collectionQueries.lists }),
    );
    renderScreen(client);

    expect(await screen.findByRole('tab', { name: '링크 1' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(titles()).toEqual(['정보 3']);
  });
});

describe('미확인만 보기', () => {
  const counts = { link: 3, image: 1, unconfirmed: 1 };
  const items = [card(1, { confirmed: false }), card(2), card(3)];

  function clientWithUnconfirmed() {
    const client = clientWithSummary();
    seed(client, 'ALL', { itemType: 'LINK' }, { count: 3, counts, items });
    seed(
      client,
      'ALL',
      { itemType: 'LINK', confirmed: false },
      { count: 1, counts, items: items.slice(0, 1) },
    );
    return client;
  }

  it('켜면 미확인만 보이고 "N개"가 바뀌지만 탭 개수는 그대로다', async () => {
    renderScreen(clientWithUnconfirmed());
    expect(screen.getByText('3개')).toBeVisible();

    await userEvent.click(unconfirmedToggle());

    expect(titles()).toEqual(['정보 1']);
    expect(screen.getByText('1개')).toBeVisible();
    expect(screen.getByRole('tab', { name: '링크 3' })).toBeVisible();
  });

  it('켠 채로 마지막 미확인을 확인하면 저절로 꺼지고 켜기 전 목록을 보인다', async () => {
    const client = clientWithUnconfirmed();
    renderScreen(client, {
      view: { ...NOTHING_PICKED, isUnconfirmedOnly: true },
    });
    expect(titles()).toEqual(['정보 1']);

    // 다시 받는 응답이 오기 전에 바로 꺼지는지 본다
    await act(() => syncOpenedCollectionItem(client, 1));

    await waitFor(() =>
      expect(titles()).toEqual(['정보 1', '정보 2', '정보 3']),
    );
    expect(unconfirmedToggle()).toBeDisabled();
    expect(pickedView()).toEqual(NOTHING_PICKED);
  });
});

describe('북마크 목록에서 마지막 하나를 끌 때', () => {
  const bookmarked = card(1, { bookmarked: true, confirmed: false });

  /** 북마크 요청의 답을 붙잡아 둔다 */
  function holdBookmark() {
    const { promise, resolve, reject } = Promise.withResolvers<null>();
    setBookmark.mockReturnValueOnce(promise);
    return {
      succeed: () => act(async () => resolve(null)),
      fail: () => act(async () => reject(failure)),
    };
  }
  const pressBookmark = () =>
    userEvent.click(screen.getByRole('button', { name: '북마크' }));

  it('응답이 오기 전에는 카드와 "0개"가 남고, 성공하면 빈 화면으로 바뀐다', async () => {
    const client = clientWithSummary(1);
    const counts = { link: 1, image: 0, unconfirmed: 1 };
    seed(client, 'BOOKMARKED', {}, { count: 1, counts, items: [bookmarked] });
    renderScreen(client, { kind: 'BOOKMARKED' });
    const request = holdBookmark();

    await pressBookmark();

    expect(screen.getByText('0개')).toBeVisible();
    expect(titles()).toEqual(['정보 1']);

    await request.succeed();

    expect(
      await screen.findByText('아직 북마크한 정보가 없어요.'),
    ).toBeVisible();
    expect(screen.queryByText('0개')).not.toBeInTheDocument();
  });

  it('하나뿐인 미확인을 끄다 실패하면 "미확인만 보기"가 켜진 채 카드가 남는다', async () => {
    const client = clientWithSummary(2);
    const counts = { link: 2, image: 0, unconfirmed: 1 };
    const items = [bookmarked, card(2, { bookmarked: true })];
    seed(client, 'BOOKMARKED', {}, { count: 2, counts, items });
    seed(
      client,
      'BOOKMARKED',
      { confirmed: false },
      { count: 1, counts, items: [bookmarked] },
    );
    const view = { ...NOTHING_PICKED, isUnconfirmedOnly: true };
    renderScreen(client, { kind: 'BOOKMARKED', view });
    const request = holdBookmark();

    await pressBookmark();
    await request.fail();

    expect(screen.getByText('북마크를 해제하지 못했어요.')).toBeVisible();
    expect(titles()).toEqual(['정보 1']);
    expect(unconfirmedToggle()).toHaveAttribute('aria-pressed', 'true');
    expect(pickedView()).toEqual(view);
  });
});

it('다른 카테고리를 고르면 탭은 처음부터 정하고 "미확인만 보기"는 남긴다', async () => {
  const client = clientWithSummary();
  const counts = { link: 2, image: 1, unconfirmed: 1 };
  const page = { count: 2, counts, items: [card(1, { confirmed: false })] };
  seed(client, 'ALL', { itemType: 'LINK' }, page);
  seed(client, 'ALL', { itemType: 'IMAGE' }, page);
  seed(client, 'ALL', { itemType: 'IMAGE', confirmed: false }, page);
  seed(client, 'ALL', { category: 'PLACE', itemType: 'LINK' }, page);
  seed(
    client,
    'ALL',
    { category: 'PLACE', itemType: 'LINK', confirmed: false },
    page,
  );
  renderScreen(client, {
    view: { categoryCode: null, itemType: 'IMAGE', isUnconfirmedOnly: true },
  });

  await userEvent.click(
    screen.getByRole('button', { name: '전체, 카테고리 선택' }),
  );
  await userEvent.click(screen.getByRole('button', { name: '맛집·장소' }));

  await waitFor(() =>
    expect(pickedView()).toEqual({
      categoryCode: 'PLACE',
      itemType: null,
      isUnconfirmedOnly: true,
    }),
  );
  expect(
    screen.getByRole('button', { name: '맛집·장소, 카테고리 선택' }),
  ).toBeVisible();
  expect(screen.getByRole('tab', { name: '링크 2' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

describe('목록을 받지 못하면', () => {
  const counts = { link: 1, image: 1, unconfirmed: 1 };
  const linkPage = { count: 1, counts, items: [card(1, { confirmed: false })] };

  const failureNotice = () => screen.findByRole('alert');
  const seedImages = (client: Client) =>
    seed(
      client,
      'ALL',
      { itemType: 'IMAGE' },
      { count: 1, counts, items: [card(9)] },
    );

  async function renderFailed(client: Client) {
    respondLists(() => null);
    renderScreen(client);
    expect(await failureNotice()).toHaveTextContent(
      '정보를 불러오지 못했어요.',
    );
    respondLists(() => linkPage);
  }

  it('제목과 탭 이름만 남기고 "N개"와 "미확인만 보기"는 숨긴다', async () => {
    await renderFailed(clientWithSummary());

    expect(screen.getByRole('heading', { name: /전체/ })).toBeVisible();
    expect(screen.getByRole('tab', { name: '링크' })).toBeVisible();
    expect(screen.queryByText(/^\d+개$/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '미확인만 보기' }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: '다시 불러오기' }),
    );

    expect(await screen.findByText('정보 1')).toBeVisible();
  });

  it('다시 들어오면 새로 받는다', async () => {
    const client = clientWithSummary();
    await renderFailed(client);

    cleanup();
    renderScreen(client);

    expect(await screen.findByText('정보 1')).toBeVisible();
  });

  it('다른 탭은 그대로 보이고, 그 탭을 보고 오면 새로 받는다', async () => {
    const client = clientWithSummary();
    seedImages(client);
    await renderFailed(client);

    await userEvent.click(screen.getByRole('tab', { name: '이미지' }));
    expect(titles()).toEqual(['정보 9']);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: '링크 1' }));

    expect(await screen.findByText('정보 1')).toBeVisible();
  });

  it('정리가 끝나 현황이 바뀌면 새로 받는다', async () => {
    const client = clientWithSummary(1, 1);
    await renderFailed(client);
    const { queryKey } = collectionQueries.summary();
    const before = client.getQueryData(queryKey);
    if (before === undefined) throw new Error('현황을 심지 않았다');

    // 서버에서 현황을 새로 받은 것처럼 바꾼다
    await act(() =>
      client.fetchQuery({
        queryKey,
        queryFn: () => ({ ...before, inProgressCount: 0 }),
        staleTime: 0,
      }),
    );

    expect(await screen.findByText('정보 1')).toBeVisible();
  });

  it('"미확인만 보기"를 켜다 실패해도 "N개"와 "미확인만 보기"를 숨긴다', async () => {
    const client = clientWithSummary();
    seed(client, 'ALL', { itemType: 'LINK' }, linkPage);
    respondLists(() => null);
    renderScreen(client);

    await userEvent.click(unconfirmedToggle());

    expect(await failureNotice()).toBeVisible();
    expect(screen.queryByText(/^\d+개$/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '미확인만 보기' }),
    ).not.toBeInTheDocument();
  });
});

it('자동으로 다시 정리하기를 기다리는 카드가 있으면 정리 중인 개수가 0이어도 현황을 이어서 확인한다', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    const client = clientWithSummary(1, 0);
    seed(
      client,
      'ALL',
      { itemType: 'LINK' },
      {
        count: 1,
        counts: { link: 1, image: 0, unconfirmed: 0 },
        items: [card(1, { processStatus: 'PENDING' })],
      },
    );
    renderScreen(client);
    expect(getSummary).not.toHaveBeenCalled();

    await act(() => vi.advanceTimersByTimeAsync(5_000));

    expect(getSummary).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
  }
});

it('정리 중인 카드가 있는데 다른 화면에 10초 다녀오면 현황을 바로 다시 받는다', () => {
  const client = clientWithSummary();
  const { queryKey } = collectionQueries.summary();
  client.setQueryData(queryKey, client.getQueryData(queryKey), {
    updatedAt: Date.now() - 10_000,
  });
  seed(
    client,
    'ALL',
    { itemType: 'LINK' },
    {
      count: 1,
      counts: { link: 1, image: 0, unconfirmed: 0 },
      items: [card(1, { processStatus: 'PROCESSING', category: null })],
    },
  );

  renderScreen(client);

  expect(getSummary).toHaveBeenCalledOnce();
});

it('정리 중인 카드를 누르면 정리가 끝나야 볼 수 있다고 알린다', async () => {
  const client = clientWithSummary();
  seed(
    client,
    'ALL',
    { itemType: 'LINK' },
    {
      count: 1,
      counts: { link: 1, image: 0, unconfirmed: 1 },
      items: [card(1, { processStatus: 'PENDING', confirmed: false })],
    },
  );
  renderScreen(client);

  await userEvent.click(screen.getByRole('button', { name: /정보 1/ }));

  expect(screen.getByText('정리가 끝나면 볼 수 있어요.')).toBeInTheDocument();
});

describe('카테고리 선택', () => {
  const page = {
    count: 0,
    counts: { link: 0, image: 0, unconfirmed: 0 },
    items: [],
  };
  const picker = () => screen.queryByRole('button', { name: /카테고리 선택/ });

  it('담은 것이 하나도 없으면 없다', () => {
    const client = clientWithSummary(0);
    seed(client, 'ALL', { itemType: 'LINK' }, page);
    renderScreen(client);

    expect(picker()).not.toBeInTheDocument();
  });

  it('북마크 목록에는 탭과 함께 없다', () => {
    const client = clientWithSummary();
    seed(client, 'BOOKMARKED', {}, page);
    renderScreen(client, { kind: 'BOOKMARKED' });

    expect(picker()).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.getByText('아직 북마크한 정보가 없어요.')).toBeVisible();
  });
});

describe('동의를 철회해 정리가 멈춤', () => {
  const NOTICE = /외부 AI 전송 동의를 철회해서 정리가 멈췄어요/;
  const counts = { link: 1, image: 1, unconfirmed: 0 };

  const setAgreed = (client: Client, aiTransferAgreed: boolean) =>
    client.setQueryData(
      memberQueries.me().queryKey,
      myInfoSchema.parse({
        memberId: 1,
        nickname: '회원',
        loginProvider: 'KAKAO',
        email: null,
        joinedAt: '2026-12-01T00:00:00Z',
        termsAgreementRequired: false,
        aiTransferAgreed,
      }),
    );

  function stoppedClient() {
    const client = clientWithSummary(2, 1);
    setAgreed(client, false);
    seed(
      client,
      'ALL',
      { itemType: 'LINK' },
      { count: 1, counts, items: [card(1, { processStatus: 'PENDING' })] },
    );
    seed(
      client,
      'ALL',
      { itemType: 'IMAGE' },
      { count: 1, counts, items: [card(2)] },
    );
    return client;
  }

  it('멈춘 카드는 누를 수 없고, 멈춘 것이 없는 탭에서도 안내한다', async () => {
    renderScreen(stoppedClient());

    expect(screen.getByText('정리 멈춤')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /정보 1/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /정보 1/ }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: '이미지 1' }));

    expect(titles()).toEqual(['정보 2']);
    expect(screen.getByText(NOTICE)).toBeVisible();
  });

  it('[다시 동의하기]를 누르면 이 화면에서 확인 창을 띄운다', async () => {
    renderScreen(stoppedClient());

    await userEvent.click(
      screen.getByRole('button', { name: '다시 동의하기' }),
    );

    expect(
      screen.getByRole('dialog', { name: '외부 AI 전송에 다시 동의할까요?' }),
    ).toBeVisible();
  });

  it('다시 동의하면 안내가 사라지고 "정리 중"으로 바뀐다', async () => {
    const client = stoppedClient();
    renderScreen(client);

    act(() => void setAgreed(client, true));

    expect(await screen.findByText('정리 중')).toBeVisible();
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
  });
});
