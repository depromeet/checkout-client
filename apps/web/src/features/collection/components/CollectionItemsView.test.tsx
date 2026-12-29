// 잡으려는 실패: 이미지만 있는데 빈 링크 탭을 먼저 여는 것, 직접 고른 탭을 바꿔 버리는 것,
// "미확인만 보기"를 켜면 탭 개수까지 바뀌거나, 미확인이 0개가 됐는데 켜진 채 빈 목록에 남는 것,
// 카테고리를 바꿨는데 앞에서 고른 탭이 남는 것, 한 탭을 받지 못한 실패가 다른 탭에 남거나 0개로 보이는 것,
// 정리 중인 카드를 눌러도 알리지 않는 것, 담은 것이 없거나 북마크 목록인데 카테고리 선택이 보이는 것,
// 동의를 철회해 정리가 멈췄는데 안내하지 않거나 그 카드가 눌리는 것, 다시 동의했는데 안내가 남는 것(#449)
import { useState } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionItemsView } from '@/features/collection/components/CollectionItemsView';
import type { ListKind, ListView } from '@/features/collection/utils';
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

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));

// jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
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

/** 주소 대신 상태로 쥔다. `onViewChange` 로 무엇을 주소에 담는지 본다 */
function renderView(
  client: Client,
  {
    kind = 'ALL',
    view = NOTHING_PICKED,
  }: { kind?: ListKind; view?: ListView } = {},
) {
  const onViewChange = vi.fn<(view: ListView) => void>();
  function Harness() {
    const [current, setCurrent] = useState(view);
    return (
      <CollectionItemsView
        kind={kind}
        view={current}
        onViewChange={(next) => {
          onViewChange(next);
          setCurrent(next);
        }}
      />
    );
  }
  render(
    <QueryClientProvider client={client}>
      <Harness />
    </QueryClientProvider>,
  );
  return onViewChange;
}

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
      inProgressCount,
    }),
  );
  return client;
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
    renderView(clientWithImagesOnly());

    expect(screen.getByRole('tab', { name: '이미지 2' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(titles()).toEqual(['정보 1', '정보 2']);
  });

  it('링크 탭을 직접 누르면 비었어도 그 탭을 보이고, "N개"와 "미확인만 보기"는 숨긴다', async () => {
    renderView(clientWithImagesOnly());

    await userEvent.click(screen.getByRole('tab', { name: '링크 0' }));

    expect(screen.getByText('아직 담은 링크가 없어요.')).toBeVisible();
    expect(screen.getByRole('tab', { name: '이미지 2' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '미확인만 보기' }),
    ).not.toBeInTheDocument();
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
    renderView(clientWithUnconfirmed());
    expect(screen.getByText('3개')).toBeVisible();

    await userEvent.click(unconfirmedToggle());

    expect(titles()).toEqual(['정보 1']);
    expect(screen.getByText('1개')).toBeVisible();
    expect(screen.getByRole('tab', { name: '링크 3' })).toBeVisible();
  });

  it('켠 채로 마지막 미확인을 확인하면 저절로 꺼지고 켜기 전 목록을 보인다', async () => {
    const client = clientWithUnconfirmed();
    const onViewChange = renderView(client, {
      view: { ...NOTHING_PICKED, isUnconfirmedOnly: true },
    });
    expect(titles()).toEqual(['정보 1']);
    // 다시 받는 응답은 오지 않게 붙잡는다 — 받기 전에 바로 꺼지는지 본다
    vi.stubGlobal('fetch', () => new Promise(() => {}));

    await act(() => syncOpenedCollectionItem(client, 1));

    await waitFor(() =>
      expect(titles()).toEqual(['정보 1', '정보 2', '정보 3']),
    );
    expect(unconfirmedToggle()).toBeDisabled();
    expect(onViewChange).toHaveBeenLastCalledWith(NOTHING_PICKED);
    vi.unstubAllGlobals();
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
  const onViewChange = renderView(client, {
    view: { categoryCode: null, itemType: 'IMAGE', isUnconfirmedOnly: true },
  });

  await userEvent.click(
    screen.getByRole('button', { name: '전체, 카테고리 선택' }),
  );
  await userEvent.click(screen.getByRole('button', { name: '맛집·장소' }));

  await waitFor(() =>
    expect(onViewChange).toHaveBeenLastCalledWith({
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

it('받지 못하면 제목과 탭 이름만 남기고, 다른 탭은 그대로 볼 수 있다', async () => {
  // React 가 경계에서 잡은 오류를 console.error 로 찍는다(C-49)
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  const client = clientWithSummary();
  const counts = { link: 1, image: 1, unconfirmed: 0 };
  client
    .getQueryCache()
    .build(client, {
      queryKey: collectionQueries.list('ALL', { itemType: 'LINK' }).queryKey,
    })
    .setState({
      status: 'error',
      error: ApiError.fromNetwork(new TypeError('연결 끊김'), '/items'),
    });
  seed(
    client,
    'ALL',
    { itemType: 'IMAGE' },
    { count: 1, counts, items: [card(9)] },
  );
  renderView(client);

  expect(screen.getByRole('alert')).toHaveTextContent(
    '정보를 불러오지 못했어요.',
  );
  expect(screen.getByRole('heading', { name: /전체/ })).toBeVisible();
  expect(screen.getByRole('tab', { name: '링크' })).toBeVisible();
  expect(
    screen.queryByRole('button', { name: '미확인만 보기' }),
  ).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('tab', { name: '이미지' }));

  expect(titles()).toEqual(['정보 9']);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  consoleError.mockRestore();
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
  renderView(client);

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
    renderView(client);

    expect(picker()).not.toBeInTheDocument();
  });

  it('북마크 목록에는 탭과 함께 없다', () => {
    const client = clientWithSummary();
    seed(client, 'BOOKMARKED', {}, page);
    renderView(client, { kind: 'BOOKMARKED' });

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
    renderView(stoppedClient());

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
    renderView(stoppedClient());

    await userEvent.click(
      screen.getByRole('button', { name: '다시 동의하기' }),
    );

    expect(
      screen.getByRole('dialog', { name: '외부 AI 전송에 다시 동의할까요?' }),
    ).toBeVisible();
  });

  it('다시 동의하면 안내가 사라지고 "정리 중"으로 바뀐다', async () => {
    const client = stoppedClient();
    renderView(client);

    act(() => void setAgreed(client, true));

    expect(await screen.findByText('정리 중')).toBeVisible();
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
  });
});
