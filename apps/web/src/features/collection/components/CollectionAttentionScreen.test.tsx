// 잡으려는 실패: 메모를 저장한 카드가 남거나, 카드가 먼저 사라져 저장했다고 알리지 않는 것, 분류를 시작하지 않았는데 시작했다고 알리는 것,
// 마지막 정보를 해결했는데 빈 화면에 남는 것, 앞서 받은 0개만 보고 새로 생긴 정보가 있는데 내보내는 것,
// [전체 다시 정리]를 눌러도 카드가 그대로이거나, 다시 정리할 것이 없는데 또 누를 수 있는 것(#453),
// [전체 다시 정리] 요청이 실패했는데 알리지 않는 것(#368)
// 서버 API 가 아직 없어 네트워크 층을 흉내 낸다(C-35) — 서버가 나오면 진짜 서버 확인으로 바꾼다
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionAttentionScreen } from '@/features/collection/components/CollectionAttentionScreen';
import { CollectionReturnToast } from '@/features/collection/components/CollectionReturnToast';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { setAccessToken } from '@/lib/api/access-token';
import {
  type AttentionGroup,
  getAttentionItemsSchema,
} from '@/lib/api/get-attention-items.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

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
  },
  failReason: retry === 'HIDDEN' ? null : 'TEMPORARY',
  retry,
});

/** 서버에 있는 것. 요청이 이것을 바꾼다 */
let server: Record<AttentionGroup, Item[]>;
let classification: string;
let isRetryAllBroken: boolean;
const resetAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
const daily = { used: 1, limit: 5, resetAt };

const page = () => ({ retry: server.RETRY.length, memo: server.MEMO.length });

function respond(url: URL): unknown {
  const path = url.pathname.replace(/^.*\/api\/v1/, '');
  if (path === '/items/attention') {
    const group = url.searchParams.get('group') === 'MEMO' ? 'MEMO' : 'RETRY';
    return { counts: page(), items: server[group], nextCursor: null };
  }
  if (path === '/items/3/memo') {
    server.MEMO = server.MEMO.filter(({ card }) => card.itemId !== 3);
    return { memo: '거실', classification };
  }
  if (path === '/items/retry-all') {
    server.RETRY = server.RETRY.map((failed) => ({
      ...failed,
      retry: 'IN_PROGRESS',
    }));
    return { acceptedCount: server.RETRY.length, retryLimit: daily };
  }
  if (path === '/import/limits')
    return { save: daily, retry: daily, reclassify: daily };
  return {
    unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
    total: { count: 3 },
    bookmarked: { count: 0 },
    recent: [],
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  setAccessToken('test-token');
  server = { RETRY: [], MEMO: [item(3, 'HIDDEN')] };
  classification = 'STARTED';
  isRetryAllBroken = false;
  vi.stubGlobal('fetch', (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    return Promise.resolve(
      isRetryAllBroken && url.pathname.endsWith('/retry-all')
        ? new Response(null, { status: 500 })
        : Response.json({ data: respond(url) }),
    );
  });
});
afterEach(() => vi.unstubAllGlobals());

function renderScreen(client = makeQueryClient()) {
  client.setQueryData(
    memberQueries.me().queryKey,
    myInfoSchema.parse({
      memberId: 1,
      nickname: '회원',
      loginProvider: 'KAKAO',
      email: null,
      joinedAt: '2026-12-01T00:00:00Z',
      termsAgreementRequired: false,
      aiTransferAgreed: true,
    }),
  );
  render(
    <QueryClientProvider client={client}>
      <CollectionReturnToast>
        <CollectionAttentionScreen />
      </CollectionReturnToast>
    </QueryClientProvider>,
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
])(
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

it('마지막 정보를 해결하면 컬렉션으로 옮기고 "모두 확인했어요."로 알린다', async () => {
  renderScreen();

  await saveMemo();

  expect(await screen.findByText('모두 확인했어요.')).toBeInTheDocument();
  expect(left()).toBe(1);
});

it('앞서 받은 것이 0개여도 새로 생긴 정보가 있으면 떠나지 않고 보인다', async () => {
  const client = makeQueryClient();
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

  renderScreen(client);

  expect(await screen.findByText('정보 3')).toBeVisible();
  expect(left()).toBe(0);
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

it('[전체 다시 정리] 요청이 실패하면 알리고 다시 누를 수 있다', async () => {
  server.RETRY = [item(1, 'AVAILABLE')];
  isRetryAllBroken = true;
  renderScreen();
  const retryAll = await screen.findByRole('button', {
    name: '전체 다시 정리',
  });

  await userEvent.click(retryAll);

  expect(
    await screen.findByText('잠시 후 다시 시도해 주세요.'),
  ).toBeInTheDocument();
  expect(retryAll).toBeEnabled();
});
