// 잡으려는 실패: 메모를 저장한 카드가 남거나, 카드가 먼저 사라져 저장했다고 알리지 않는 것, 분류를 시작하지 않았는데 시작했다고 알리는 것,
// 마지막 정보를 해결했는데 빈 화면에 남는 것, 앞서 받은 0개만 보고 새로 생긴 정보가 있는데 내보내는 것,
// [전체 다시 정리]를 눌러도 카드가 그대로이거나, 다시 정리할 것이 없는데 또 누를 수 있는 것(#453),
// 다시 정리 요청이 실패했는데 알리지 않거나, 동의로 막혔는데 안내 창을 띄우지 않는 것(#368),
// 메모 칸만 누르고 떠났다 돌아오면 쓰는 중으로 남는 것,
// 정리가 끝난 카드가 결과도 알리지 않고 갑자기 사라지는 것, 아직 정리 중인데 결과를 먼저 알리는 것, 다시 실패했는데 정리했다고 알리는 것(#453),
// 한 번 받지 못한 화면이 다시 들어와도 실패로 남는 것, 다시 정리하고 상세에 다녀오면 결과를 알리지 않거나 지운 것을 정리했다고 알리는 것,
// 목록 · 현황을 잠깐 받지 못했다고 정리하지 못했다고 알리거나 "정리 중"에 멈추는 것, 안내 창을 읽는 중에 다 정리되면 빈 화면에 갇히는 것(#453)
// 이번에 담은 것만 보는데 모두를 받아 오는 것, [전체 다시 정리]가 함께 정리한 다른 정보까지 정리하지 못했다고 알리는 것
// 진짜 조회 · 다시 정리 훅과 캐시를 쓰고 API 함수만 흉내 낸다(C-35)
import { Activity } from 'react';

import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { retryAllItemsSchema } from '@/features/collection/api/retry-all-items.schema';
import { updateItemMemoSchema } from '@/features/collection/api/update-item-memo.schema';
import * as collectionApi from '@/features/collection/collection-api';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionAttentionScreen } from '@/features/collection/components/CollectionAttentionScreen';
import { CollectionReturnToast } from '@/features/collection/components/CollectionReturnToast';
import { CONSENT_REQUIRED_TITLE } from '@/features/consent/consent-copy';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import * as memberApi from '@/features/member/member-api';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import {
  type AttentionGroup,
  getAttentionItemsSchema,
} from '@/lib/api/get-attention-items.schema';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
import * as itemApi from '@/lib/api/item-api';
import { retryItemSchema } from '@/lib/api/retry-item.schema';
import { removeAttentionItem } from '@/lib/query/collection-cache';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { collectionKeys } from '@/lib/query/item-cache-keys';

const { router } = vi.hoisted(() => ({
  router: { back: vi.fn(), replace: vi.fn() },
}));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

type Item = z.input<typeof getAttentionItemsSchema>['items'][number];
type Retry = Item['retry'];

const item = (itemId: number, retry: Retry): Item => ({
  card: {
    itemId,
    cardType: 'B',
    title: `정보 ${itemId}`,
    thumbnailUrl: null,
    platform: 'OTHER',
    platformName: '브런치',
    savedAt: '2026-12-27T03:00:00Z',
    memo: null,
    confirmed: false,
    bookmarked: false,
    itemType: 'LINK',
    originalUrl: `https://brunch.co.kr/${itemId}`,
    category: { code: 'ETC', name: '기타' },
    processStatus: retry === 'HIDDEN' ? 'DONE' : 'FAILED',
  },
  failReason: retry === 'HIDDEN' ? null : 'TEMPORARY',
  retry,
});

/** I-3 응답의 가져오기 카드 — 이 화면은 쓰지 않지만 응답 스키마가 받는다 */
const RETRIED_IMPORT_CARD = {
  itemId: 1,
  originalUrl: 'https://brunch.co.kr/1',
  title: null,
  platform: 'OTHER',
  platformName: '브런치',
  chip: 'FAILED',
  failReason: 'TEMPORARY',
  retryable: false,
  requestedAt: '2026-12-27T03:00:00Z',
  savedAt: '2026-12-27T03:00:00Z',
  memoNeeded: false,
  reclassifying: false,
  inCollection: true,
};

const ME = myInfoSchema.parse({
  memberId: 1,
  nickname: '회원',
  loginProvider: 'KAKAO',
  email: null,
  joinedAt: '2026-12-01T00:00:00Z',
  termsAgreementRequired: false,
  aiTransferAgreed: true,
});

/** 서버에 있는 것. 요청이 이것을 바꾼다 */
let server: Record<AttentionGroup, Item[]>;
let classification: 'STARTED' | 'LIMIT_REACHED';
/** 실패시킬 요청과 그 오류. 목록은 묶음마다 따로 실패시킨다 */
type RequestName = AttentionGroup | 'memo' | 'retry' | 'retryAll' | 'summary';
let failures: Map<RequestName, ApiError>;
/** 다시 정리 요청의 응답을 붙잡아 둔다 */
let retryGate: Promise<void>;
const resetAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
const daily = { used: 1, limit: 5, resetAt };

function failIfSet(request: RequestName) {
  const failure = failures.get(request);
  if (failure !== undefined) throw failure;
}
const startRetry = (failed: Item): Item => ({
  ...failed,
  retry: 'IN_PROGRESS',
});

beforeEach(() => {
  vi.resetAllMocks();
  // jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  server = { RETRY: [], MEMO: [item(3, 'HIDDEN')] };
  classification = 'STARTED';
  failures = new Map();
  retryGate = Promise.resolve();

  vi.spyOn(memberApi, 'getMyInfo').mockResolvedValue(ME);
  vi.spyOn(itemApi, 'getImportLimits').mockResolvedValue(
    getImportLimitsSchema.parse({
      save: daily,
      retry: daily,
      reclassify: daily,
    }),
  );
  vi.spyOn(collectionApi, 'getItemSummary').mockImplementation(async () => {
    failIfSet('summary');
    return getItemSummarySchema.parse({
      unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
      total: { count: 3 },
      bookmarked: { count: 0 },
      recent: [],
      categories: [],
      attentionCount: server.RETRY.length + server.MEMO.length,
      inProgressCount: 0,
    });
  });
  vi.spyOn(collectionApi, 'getAttentionItems').mockImplementation(
    async ({ group }) => {
      failIfSet(group);
      return getAttentionItemsSchema.parse({
        counts: { retry: server.RETRY.length, memo: server.MEMO.length },
        items: server[group],
        nextCursor: null,
      });
    },
  );
  vi.spyOn(collectionApi, 'updateItemMemo').mockImplementation(
    async (itemId, memo) => {
      failIfSet('memo');
      server.MEMO = server.MEMO.filter(({ card }) => card.itemId !== itemId);
      return updateItemMemoSchema.parse({ memo, classification });
    },
  );
  vi.spyOn(itemApi, 'retryItem').mockImplementation(async (itemId) => {
    await retryGate;
    failIfSet('retry');
    server.RETRY = server.RETRY.map((failed) =>
      failed.card.itemId === itemId ? startRetry(failed) : failed,
    );
    return retryItemSchema.parse({
      item: RETRIED_IMPORT_CARD,
      retryLimit: daily,
    });
  });
  vi.spyOn(collectionApi, 'retryAllItems').mockImplementation(async () => {
    failIfSet('retryAll');
    server.RETRY = server.RETRY.map(startRetry);
    return retryAllItemsSchema.parse({
      acceptedCount: server.RETRY.length,
      retryLimit: daily,
    });
  });
});

/** 다시 보내도 결과가 같은 실패 — 되풀이하지 않아 바로 실패한다 */
const refused = (status = 400, code = 'INVALID_INPUT') =>
  ApiError.fromResponse(status, { code, message: '실패' }, '/items');

interface ScreenProps {
  client: QueryClient;
  /** 다른 화면에 가 있으면 숨긴다 — Next 가 화면을 옮길 때 하는 것과 같다 */
  mode: 'visible' | 'hidden';
  batchId?: number | null;
}

function Screen({ client, mode, batchId = null }: ScreenProps) {
  return (
    <QueryClientProvider client={client}>
      <CollectionReturnToast>
        <Activity mode={mode}>
          <CollectionAttentionScreen batchId={batchId} />
        </Activity>
      </CollectionReturnToast>
    </QueryClientProvider>
  );
}

/** 화면을 숨겼다 보였다 하는 함수를 돌려준다 */
function renderScreen(client = makeQueryClient()) {
  client.setQueryData(memberQueries.me().queryKey, ME);
  const view = render(<Screen client={client} mode="visible" />);
  return (mode: ScreenProps['mode']) =>
    view.rerender(<Screen client={client} mode={mode} />);
}

/** 한참 전에 두 묶음이 모두 0개인 것을 받아 두었다 */
function seedEmpty(client: QueryClient) {
  const empty = getAttentionItemsSchema.parse({
    counts: { retry: 0, memo: 0 },
    items: [],
    nextCursor: null,
  });
  for (const group of ['RETRY', 'MEMO'] as const)
    client.setQueryData(
      collectionQueries.attention(group).queryKey,
      { pages: [empty], pageParams: [null] },
      { updatedAt: Date.now() - 60_000 },
    );
}

async function saveMemo() {
  await userEvent.type(
    await screen.findByRole('textbox', { name: '정보 3 메모' }),
    '거실',
  );
  await userEvent.click(screen.getByRole('button', { name: '저장' }));
}
const left = () =>
  router.back.mock.calls.length + router.replace.mock.calls.length;

it.each([
  {
    result: 'STARTED',
    message: '메모를 저장하고 카테고리 분류를 시작했어요.',
  },
  { result: 'LIMIT_REACHED', message: '메모를 저장했어요.' },
] as const)(
  '메모를 저장하면 카드가 빠지고, 분류가 $result 면 "$message"로 알린다',
  async ({ result, message }) => {
    server.RETRY = [item(1, 'AVAILABLE')];
    classification = result;
    renderScreen();

    await saveMemo();

    expect(await screen.findByText(message)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText('정보 3')).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole('heading', { name: /확인이 필요한 정보가 1개 있어요/ }),
    ).toBeVisible();
    expect(left()).toBe(0);
  },
);

it('메모 칸만 누르고 떠났다 돌아오면 쓰기가 끝나 있다', async () => {
  const show = renderScreen();
  await userEvent.click(
    await screen.findByRole('textbox', { name: '정보 3 메모' }),
  );
  expect(screen.getByRole('button', { name: '저장' })).toBeInTheDocument();

  show('hidden');
  show('visible');

  expect(screen.queryByRole('button', { name: '저장' })).toBeNull();
});

it('다른 기기에서 지운 정보에 메모를 저장하면 알리고 목록에서 뺀다', async () => {
  server.MEMO = [item(3, 'HIDDEN'), item(4, 'HIDDEN')];
  renderScreen();
  await screen.findByText('정보 3');
  server.MEMO = [item(4, 'HIDDEN')];
  failures.set('memo', refused(404, 'ITEM_NOT_FOUND'));

  await saveMemo();

  expect(
    await screen.findByText('메모를 저장하지 못했어요. 다시 시도해 주세요.'),
  ).toBeInTheDocument();
  await waitFor(() =>
    expect(screen.queryByText('정보 3')).not.toBeInTheDocument(),
  );
  expect(screen.getByText('정보 4')).toBeVisible();
});

it('마지막 정보를 해결하면 컬렉션으로 옮기고 "모두 확인했어요."로 알린다', async () => {
  renderScreen();

  await saveMemo();

  expect(await screen.findByText('모두 확인했어요.')).toBeInTheDocument();
  expect(left()).toBe(1);
});

it('앞서 받은 것이 0개여도 새로 생긴 정보가 있으면 떠나지 않고 보인다', async () => {
  const client = makeQueryClient();
  seedEmpty(client);

  renderScreen(client);

  expect(await screen.findByText('정보 3')).toBeVisible();
  expect(left()).toBe(0);
});

it('앞서 받은 것이 0개인데 다시 받지 못하면 떠나지 않고 알린다', async () => {
  const client = makeQueryClient();
  seedEmpty(client);
  failures.set('MEMO', refused());

  renderScreen(client);

  expect(
    await screen.findByText('정보를 불러오지 못했어요.'),
  ).toBeInTheDocument();
  expect(left()).toBe(0);
  failures.clear();
  await userEvent.click(screen.getByRole('button', { name: '다시 불러오기' }));
  expect(await screen.findByText('정보 3')).toBeVisible();
});

it('받지 못했던 화면에 다시 들어오면 새로 받아 보인다', async () => {
  const client = makeQueryClient();
  failures.set('RETRY', refused());
  renderScreen(client);
  await screen.findByText('정보를 불러오지 못했어요.');

  cleanup();
  failures.clear();
  renderScreen(client);

  expect(await screen.findByText('정보 3')).toBeVisible();
  expect(
    screen.queryByText('정보를 불러오지 못했어요.'),
  ).not.toBeInTheDocument();
});

it('[전체 다시 정리]를 누르면 카드가 모두 정리 중이 되고 다시 누를 수 없다', async () => {
  server.RETRY = [item(1, 'AVAILABLE'), item(2, 'AVAILABLE')];
  renderScreen();
  const retryAll = await screen.findByRole('button', {
    name: '전체 다시 정리',
  });

  await userEvent.click(retryAll);

  await waitFor(() =>
    expect(screen.getAllByRole('button', { name: '정리 중' })).toHaveLength(2),
  );
  expect(retryAll).toBeDisabled();
});

it.each([
  { name: '전체 다시 정리', request: 'retryAll' },
  { name: '다시 정리하기', request: 'retry' },
] as const)(
  '[$name] 요청이 실패하면 알리고 다시 누를 수 있다',
  async ({ name, request }) => {
    server.RETRY = [item(1, 'AVAILABLE')];
    failures.set(request, ApiError.fromResponse(500, null, '/items'));
    renderScreen();
    const button = await screen.findByRole('button', { name });

    await userEvent.click(button);

    expect(
      await screen.findByText('잠시 후 다시 시도해 주세요.'),
    ).toBeInTheDocument();
    expect(await screen.findByRole('button', { name })).toBeEnabled();
  },
);

it('다른 기기에서 동의를 철회해 막히면 안내 창을 띄운다', async () => {
  server.RETRY = [item(1, 'AVAILABLE')];
  failures.set('retry', refused(403, 'AUTH_TERMS_AGREEMENT_REQUIRED'));
  renderScreen();

  await userEvent.click(
    await screen.findByRole('button', { name: '다시 정리하기' }),
  );

  expect(
    await screen.findByRole('dialog', { name: CONSENT_REQUIRED_TITLE }),
  ).toBeVisible();
  expect(
    screen.queryByText('잠시 후 다시 시도해 주세요.'),
  ).not.toBeInTheDocument();
});

describe('다시 정리한 결과', () => {
  /** 서버에서 정리가 진행된 뒤 목록을 새로 받은 것처럼 한다 */
  async function progress(client: QueryClient, retry: Item[]) {
    server.RETRY = retry;
    await act(() =>
      client.refetchQueries({
        queryKey: collectionQueries.attention('RETRY').queryKey,
      }),
    );
  }
  /** 누른 요청을 서버가 받아들이고 목록까지 새로 받았다 */
  const accepted = (client: QueryClient) =>
    waitFor(() => expect(client.isMutating()).toBe(0));
  const heading = (count: number) =>
    screen.findByRole('heading', {
      name: `확인이 필요한 정보가 ${count}개 있어요`,
    });

  async function pressRetry() {
    server.RETRY = [item(1, 'AVAILABLE'), item(2, 'AVAILABLE')];
    const client = makeQueryClient();
    const show = renderScreen(client);
    const [first] = await screen.findAllByRole('button', {
      name: '다시 정리하기',
    });
    await userEvent.click(first);
    await accepted(client);
    expect(screen.getByRole('button', { name: '정리 중' })).toBeDisabled();
    return { client, show };
  }

  it('정리되면 알린 뒤 카드를 접고 개수를 줄인다', async () => {
    const { client } = await pressRetry();

    await progress(client, [item(2, 'AVAILABLE')]);

    expect(await screen.findByText('정보를 정리했어요.')).toBeInTheDocument();
    expect(screen.getByText('정보 1')).toBeInTheDocument();
    expect(await heading(2)).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByText('정보 1')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('정보 2')).toBeVisible();
  });

  it('따로 누른 것이 한 번에 끝나 있으면 같이 접고 한 번만 알린다', async () => {
    const { client } = await pressRetry();
    await userEvent.click(
      screen.getByRole('button', { name: '다시 정리하기' }),
    );
    await accepted(client);

    await progress(client, []);

    expect(
      await screen.findByText('정보 2개를 정리했어요.'),
    ).toBeInTheDocument();
    expect(await heading(1)).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByText(/^정보 [12]$/)).not.toBeInTheDocument(),
    );
    expect(screen.getByText('정보 3')).toBeVisible();
  });

  it('하나를 누르고 바로 전체를 눌러도 두 번 세지 않는다', async () => {
    server.RETRY = [item(1, 'AVAILABLE'), item(2, 'AVAILABLE')];
    const client = makeQueryClient();
    renderScreen(client);
    const [first] = await screen.findAllByRole('button', {
      name: '다시 정리하기',
    });
    act(() => {
      first.click();
      screen.getByRole('button', { name: '전체 다시 정리' }).click();
    });
    await accepted(client);

    await progress(client, []);

    expect(
      await screen.findByText('정보 2개를 정리했어요.'),
    ).toBeInTheDocument();
  });

  it('다시 실패하면 알리고 버튼을 되돌린다', async () => {
    const { client } = await pressRetry();

    await progress(client, [item(1, 'AVAILABLE'), item(2, 'AVAILABLE')]);

    expect(
      await screen.findByText('정보를 정리하지 못했어요.'),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: '다시 정리하기' }),
    ).toHaveLength(2);
  });

  it('[전체 다시 정리]는 모두 끝난 뒤 한 번만 알린다', async () => {
    server.RETRY = [1, 2, 3].map((itemId) => item(itemId, 'AVAILABLE'));
    const client = makeQueryClient();
    renderScreen(client);
    await userEvent.click(
      await screen.findByRole('button', { name: '전체 다시 정리' }),
    );
    await accepted(client);
    expect(screen.getByRole('button', { name: '전체 정리 중' })).toBeDisabled();

    await progress(client, [item(2, 'IN_PROGRESS'), item(3, 'IN_PROGRESS')]);
    await waitFor(() =>
      expect(screen.queryByText('정보 1')).not.toBeInTheDocument(),
    );
    expect(screen.queryByText(/정리했어요/)).not.toBeInTheDocument();

    await progress(client, [item(3, 'AVAILABLE')]);
    expect(
      await screen.findByText('2개를 정리했어요. 1개는 정리하지 못했어요.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '전체 다시 정리' }),
    ).toBeEnabled();
  });

  it('마지막 정보였으면 접은 뒤 "모두 확인했어요."만 띄운다', async () => {
    server = { RETRY: [item(1, 'AVAILABLE')], MEMO: [] };
    const client = makeQueryClient();
    renderScreen(client);
    await userEvent.click(
      await screen.findByRole('button', { name: '다시 정리하기' }),
    );
    await accepted(client);
    const headings: (string | null)[] = [];
    router.back.mockImplementation(() => {
      for (const { textContent } of screen.queryAllByRole('heading'))
        headings.push(textContent);
    });

    await progress(client, []);

    expect(screen.getByText('정보 1')).toBeInTheDocument();
    expect(left()).toBe(0);
    expect(screen.queryByText('정보를 정리했어요.')).not.toBeInTheDocument();
    expect(await screen.findByText('모두 확인했어요.')).toBeInTheDocument();
    // 떠날 때까지 0개로 바꾸지 않는다
    expect(headings).toContain('확인이 필요한 정보가 1개 있어요');
  });

  it('[전체 다시 정리]로 하나만 정리돼도 개수로 알린다', async () => {
    server.RETRY = [item(1, 'AVAILABLE')];
    const client = makeQueryClient();
    renderScreen(client);
    await userEvent.click(
      await screen.findByRole('button', { name: '전체 다시 정리' }),
    );
    await accepted(client);

    await progress(client, []);

    expect(
      await screen.findByText('정보 1개를 정리했어요.'),
    ).toBeInTheDocument();
  });

  it('상세에 다녀와도 이어서 지켜보고 알린다', async () => {
    const { client, show } = await pressRetry();
    show('hidden');
    show('visible');
    expect(screen.getByRole('button', { name: '정리 중' })).toBeDisabled();

    await progress(client, [item(2, 'AVAILABLE')]);

    expect(await screen.findByText('정보를 정리했어요.')).toBeInTheDocument();
  });

  it('누르고 응답이 오기 전에 상세로 가도 끝나면 알린다', async () => {
    server.RETRY = [item(1, 'AVAILABLE'), item(2, 'AVAILABLE')];
    const { promise, resolve } = Promise.withResolvers<void>();
    retryGate = promise;
    const client = makeQueryClient();
    const show = renderScreen(client);
    const [first] = await screen.findAllByRole('button', {
      name: '다시 정리하기',
    });
    await userEvent.click(first);
    show('hidden');
    resolve();
    await accepted(client);
    show('visible');

    await progress(client, [item(2, 'AVAILABLE')]);

    expect(await screen.findByText('정보를 정리했어요.')).toBeInTheDocument();
  });

  it.each([
    { name: '상세에서 지우거나 메모를 쓰고 돌아오면', isBackFirst: false },
    { name: '상세에서 보낸 저장이 돌아온 뒤에 끝나면', isBackFirst: true },
  ])('$name 정리했다고 알리지 않는다', async ({ isBackFirst }) => {
    const { client, show } = await pressRetry();
    show('hidden');
    if (isBackFirst) show('visible');
    server.RETRY = [item(2, 'AVAILABLE')];
    act(() => removeAttentionItem(client, 1));
    show('visible');

    await progress(client, [item(2, 'AVAILABLE')]);

    await waitFor(() =>
      expect(screen.queryByText('정보 1')).not.toBeInTheDocument(),
    );
    expect(screen.queryByText(/정리(했|하지 못했)어요\./)).toBeNull();
  });

  it('받아들여졌는데 목록을 다시 받지 못하면 정리 중으로 두고, 받으면 결과를 알린다', async () => {
    server.RETRY = [item(1, 'AVAILABLE'), item(2, 'AVAILABLE')];
    const client = makeQueryClient();
    renderScreen(client);
    const [first] = await screen.findAllByRole('button', {
      name: '다시 정리하기',
    });
    failures.set('RETRY', refused());
    await userEvent.click(first);
    await accepted(client);

    expect(
      await screen.findByRole('button', { name: '정리 중' }),
    ).toBeDisabled();
    expect(screen.queryByText('정보를 정리하지 못했어요.')).toBeNull();

    failures.clear();
    await progress(client, [item(2, 'AVAILABLE')]);
    expect(await screen.findByText('정보를 정리했어요.')).toBeInTheDocument();
  });

  it('현황이 지켜보지 못해도 끝난 것을 안다', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await pressRetry();
      failures.set('summary', refused());
      server.RETRY = [item(1, 'AVAILABLE'), item(2, 'AVAILABLE')];

      await act(() => vi.advanceTimersByTimeAsync(5_000));

      expect(
        await screen.findByText('정보를 정리하지 못했어요.'),
      ).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('안내 창', () => {
  const openReason = async () => {
    await userEvent.click(
      screen.getByRole('button', { name: '왜 정리하지 못했나요?' }),
    );
    return screen.getByRole('dialog', { name: '왜 정리하지 못했나요?' });
  };
  const finishRetry = async (client: QueryClient) => {
    server.RETRY = [];
    await act(() =>
      client.refetchQueries({
        queryKey: collectionQueries.attention('RETRY').queryKey,
      }),
    );
  };

  it('읽는 중에 묶음이 비어 사라져도 창은 남는다', async () => {
    server.RETRY = [item(1, 'IN_PROGRESS')];
    const client = makeQueryClient();
    renderScreen(client);
    await screen.findByText('정보 1');
    const sheet = await openReason();

    await finishRetry(client);

    await waitFor(() =>
      expect(screen.queryByText('정보 1')).not.toBeInTheDocument(),
    );
    expect(sheet).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: '확인' }));
    await waitFor(() => expect(sheet).not.toBeVisible());
  });

  it('읽는 중에 마지막 정보가 정리돼도 컬렉션으로 옮긴다', async () => {
    server = { RETRY: [item(1, 'IN_PROGRESS')], MEMO: [] };
    const client = makeQueryClient();
    renderScreen(client);
    await screen.findByText('정보 1');
    await openReason();
    // 창이 쌓은 기록이 남은 채 뒤로 가면 창만 닫힌다
    const entries: unknown[] = [];
    router.back.mockImplementation(() => entries.push(window.history.state));

    await finishRetry(client);

    await waitFor(() => expect(entries).toEqual([null]));
  });
});

it('이번에 담은 것만 볼 때는 두 묶음 모두 그 담기 번호로 받는다', async () => {
  const client = makeQueryClient();
  client.setQueryData(memberQueries.me().queryKey, ME);
  render(<Screen client={client} mode="visible" batchId={7} />);
  await screen.findByRole('heading', { level: 1 });
  const calls = vi.mocked(collectionApi.getAttentionItems).mock.calls;
  expect(new Set(calls.map(([{ group }]) => group))).toEqual(
    new Set(['RETRY', 'MEMO']),
  );
  expect(calls.every(([{ batchId }]) => batchId === 7)).toBe(true);
});

it('이번에 담은 것만 볼 때 [전체 다시 정리]의 결과는 이 목록에 있던 것만 센다', async () => {
  server = {
    RETRY: [item(1, 'AVAILABLE'), item(2, 'AVAILABLE')],
    MEMO: [],
  };
  // 목록 밖의 정보까지 다섯 개를 다시 정리했다
  vi.mocked(collectionApi.retryAllItems).mockImplementation(async () => {
    server.RETRY = server.RETRY.map(startRetry);
    return retryAllItemsSchema.parse({ acceptedCount: 5, retryLimit: daily });
  });
  const client = makeQueryClient();
  client.setQueryData(memberQueries.me().queryKey, ME);
  render(<Screen client={client} mode="visible" batchId={7} />);
  await userEvent.click(
    await screen.findByRole('button', { name: '전체 다시 정리' }),
  );
  await waitFor(() =>
    expect(screen.getAllByRole('button', { name: '정리 중' })).toHaveLength(2),
  );

  server.RETRY = [item(2, 'AVAILABLE')];
  await act(() =>
    client.invalidateQueries({ queryKey: collectionKeys.attentions }),
  );
  expect(
    await screen.findByText('1개를 정리했어요. 1개는 정리하지 못했어요.'),
  ).toBeInTheDocument();
});

it('이번에 담은 것만 볼 때 목록 밖의 것이 함께 정리돼도, 한도가 남지 않은 정보를 정리하지 못한 것으로 세지 않는다', async () => {
  const limited = item(3, 'LIMIT_REACHED');
  server = { RETRY: [item(1, 'AVAILABLE'), limited], MEMO: [] };
  vi.mocked(collectionApi.retryAllItems).mockImplementation(async () => {
    server.RETRY = [startRetry(item(1, 'AVAILABLE')), limited];
    return retryAllItemsSchema.parse({ acceptedCount: 2, retryLimit: daily });
  });
  const client = makeQueryClient();
  client.setQueryData(memberQueries.me().queryKey, ME);
  render(<Screen client={client} mode="visible" batchId={7} />);
  await userEvent.click(
    await screen.findByRole('button', { name: '전체 다시 정리' }),
  );
  await screen.findByRole('button', { name: '정리 중' });

  server.RETRY = [limited];
  await act(() =>
    client.invalidateQueries({ queryKey: collectionKeys.attentions }),
  );
  expect(await screen.findByText(/정리했어요/)).not.toHaveTextContent(
    '정리하지 못했어요',
  );
});

it('이번에 담은 것만 볼 때 마지막 정보를 해결하면 담기 결과가 아니라 컬렉션으로 옮긴다', async () => {
  const client = makeQueryClient();
  client.setQueryData(memberQueries.me().queryKey, ME);
  render(<Screen client={client} mode="visible" batchId={7} />);

  await saveMemo();

  expect(await screen.findByText('모두 확인했어요.')).toBeInTheDocument();
  expect(router.replace).toHaveBeenCalledExactlyOnceWith('/collection');
  expect(router.back).not.toHaveBeenCalled();
});
