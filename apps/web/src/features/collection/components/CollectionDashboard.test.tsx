// 잡으려는 실패: 저장물이 있는데 0개라고 안내하거나 그 반대인 것, 모두 정리 중인데 담으라고 안내하는 것,
// 저장물을 모두 지운 뒤에도 앞서 받은 인사이트가 남는 것, 카테고리 카드가 다른 카테고리 목록으로 가는 것,
// 썸네일을 불러오지 못한 자리가 깨진 그림으로 남는 것,
// 인사이트 하나가 실패해 현황 · 진열대까지 막히는 것, 다시 받다 또 실패했는데 알리지 않는 것,
// 한 번 실패한 인사이트가 대시보드에 다시 들어오거나 정리가 끝나도 실패 화면으로 남는 것(#446), 확인이 필요한 정보가 없는데 배너가 남는 것,
// 정리가 끝나 개수가 바뀌었는데 인사이트 · 목록이 옛 값으로 남거나, 그대로인데 5초마다 인사이트까지 다시 받는 것(#446),
// 다른 화면에 다녀온 사이 정리가 끝났는데 진열대가 옛 개수로 남는 것(#508)
import { QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import {
  getItemInsightSchema,
  type ItemInsight,
} from '@/features/collection/api/get-item-insight.schema';
import * as collectionApi from '@/features/collection/collection-api';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CategoryShelf } from '@/features/collection/components/CategoryShelf';
import { CollectionDashboard } from '@/features/collection/components/CollectionDashboard';
import { InsightHeadline } from '@/features/collection/components/InsightHeadline';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import {
  getItemSummarySchema,
  summaryCategorySchema,
} from '@/lib/api/get-item-summary.schema';
import { getItemsSchema } from '@/lib/api/get-items.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { ROUTES } from '@/lib/routes';

const THUMBNAIL = 'https://example.com/thumbnail.png';

const { insight } = getItemInsightSchema.parse({
  insight: {
    category: { code: 'PLACE', name: '맛집·장소' },
    count: 1200,
    thumbnailUrls: [THUMBNAIL],
  },
});
const place = summaryCategorySchema.parse({
  code: 'PLACE',
  name: '맛집·장소',
  count: 1200,
  thumbnailUrl: THUMBNAIL,
});

describe('InsightHeadline', () => {
  it('가장 많이 담은 카테고리와 개수를 보인다', () => {
    render(<InsightHeadline insight={insight} totalCount={1200} />);

    expect(screen.getByRole('region', { name: '인사이트' })).toHaveTextContent(
      '최근 30일 동안맛집·장소 정보를 1,200개 담았어요',
    );
  });

  it.each([
    { name: '저장물이 0개', insight, totalCount: 0, text: /아직 담은 정보가/ },
    {
      name: '보여 줄 인사이트가 없음',
      insight: null,
      totalCount: 2,
      text: /정보가 더 모이면/,
    },
  ])('$name — 안내로 바뀐다', ({ insight: shown, totalCount, text }) => {
    render(<InsightHeadline insight={shown} totalCount={totalCount} />);

    expect(screen.getByText(text)).toBeVisible();
    expect(screen.queryByText('최근 30일 동안')).not.toBeInTheDocument();
  });
});

describe('CategoryShelf', () => {
  it('카드를 누르면 그 카테고리의 목록으로 간다', () => {
    render(<CategoryShelf categories={[place]} totalCount={1200} />);

    expect(
      screen.getByRole('link', { name: '1,200 맛집·장소' }),
    ).toHaveAttribute('href', '/collection/all?category=PLACE');
  });

  it('썸네일을 불러오지 못하면 대체 이미지로 바꾼다', () => {
    const { container } = render(
      <CategoryShelf categories={[place]} totalCount={1200} />,
    );
    // 카드 위 그림과 앞판 뒤로 비치는 그림
    const broken = () => container.querySelectorAll(`img[src="${THUMBNAIL}"]`);
    expect(broken()).toHaveLength(2);

    broken().forEach((image) => fireEvent.error(image));

    expect(broken()).toHaveLength(0);
    expect(container.querySelectorAll('img')).toHaveLength(2);
  });

  it.each([
    { totalCount: 0, text: '+를 눌러 정보를 담아 보세요.' },
    { totalCount: 3, text: '정보를 정리하고 있어요.' },
  ])(
    '보일 카테고리가 없고 전체가 $totalCount 개면 "$text"',
    ({ totalCount, text }) => {
      render(
        <CategoryShelf
          categories={[{ ...place, count: 0 }]}
          totalCount={totalCount}
        />,
      );

      expect(screen.getByText(text)).toBeVisible();
    },
  );
});

describe('CollectionDashboard', () => {
  const received: ItemInsight = {
    category: { code: 'PLACE', name: '맛집·장소' },
    count: 7,
    thumbnailUrls: [],
  };
  // 실제 조회와 구독을 쓰고, 서버에 묻는 자리에서 답만 정한다. 현황은 아래 `receive` 로만 바뀐다
  const getInsight = vi.spyOn(collectionApi, 'getItemInsight');
  const getSummary = vi.spyOn(collectionApi, 'getItemSummary');

  beforeEach(() => {
    getInsight.mockReset().mockResolvedValue(received);
    getSummary.mockReset().mockReturnValue(new Promise(() => {}));
  });
  afterAll(() => {
    vi.restoreAllMocks();
  });

  const summary = (patch: Partial<z.input<typeof getItemSummarySchema>>) =>
    getItemSummarySchema.parse({
      unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
      total: { count: 1200 },
      bookmarked: { count: 0 },
      recent: [],
      categories: [place],
      attentionCount: 0,
      inProgressCount: 1,
      ...patch,
    });

  function renderDashboard(
    current: ReturnType<typeof summary>,
    { insightFailed } = { insightFailed: false },
  ) {
    const client = makeQueryClient();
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
    client.setQueryData(collectionQueries.summary().queryKey, current);
    client.setQueryData(collectionQueries.list('ALL').queryKey, {
      pages: [
        getItemsSchema.parse({
          count: 0,
          counts: null,
          items: [],
          nextCursor: null,
        }),
      ],
      pageParams: [null],
    });
    if (!insightFailed)
      client.setQueryData(collectionQueries.insight().queryKey, insight);
    show(client);
    return client;
  }

  const show = (client: ReturnType<typeof makeQueryClient>) =>
    render(
      <QueryClientProvider client={client}>
        <CollectionDashboard />
      </QueryClientProvider>,
    );

  it('확인이 필요한 정보가 있으면 배너가 그 목록으로 간다', () => {
    renderDashboard(summary({ attentionCount: 4 }));

    expect(
      screen.getByRole('link', { name: '확인이 필요한 정보 4개' }),
    ).toHaveAttribute('href', ROUTES.collectionAttention);
  });

  it('확인이 필요한 정보가 0개면 배너가 없다', () => {
    renderDashboard(summary({ attentionCount: 0 }));

    expect(screen.queryByText('확인이 필요한 정보')).not.toBeInTheDocument();
  });

  describe('인사이트를 받지 못하면', () => {
    const retryButton = () =>
      screen.findByRole('button', { name: '다시 불러오기' });

    // 4xx 는 되풀이하지 않아 바로 실패로 끝난다
    const failure = ApiError.fromResponse(400, null, '/items/insight');

    /** 다음 응답을 붙잡아 두었다가 돌려주는 함수로 끝낸다 */
    function hold() {
      const { promise, resolve } = Promise.withResolvers<ItemInsight | null>();
      getInsight.mockReturnValueOnce(promise);
      return () => act(async () => resolve(received));
    }

    async function renderFailed() {
      getInsight.mockRejectedValueOnce(failure);
      const client = renderDashboard(summary({}), { insightFailed: true });
      await retryButton();
      return client;
    }

    it('현황 · 진열대를 보이고, [다시 불러오기]를 누르는 동안 불러오는 틀로 바뀐다', async () => {
      await renderFailed();
      expect(screen.getByRole('alert')).toHaveTextContent(
        '인사이트를 불러오지 못했어요',
      );
      expect(screen.getByRole('link', { name: '전체 1,200' })).toBeVisible();
      expect(
        screen.getByRole('link', { name: '1,200 맛집·장소' }),
      ).toBeVisible();

      const answer = hold();
      await userEvent.click(await retryButton());
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();

      await answer();
      expect(await screen.findByText('7개 담았어요')).toBeVisible();
      expect(getInsight).toHaveBeenCalledTimes(2);
    });

    it('다시 받다 또 실패하면 실패 화면으로 돌아와 토스트로 알린다', async () => {
      await renderFailed();
      expect(
        screen.queryByText('잠시 후 다시 시도해 주세요.'),
      ).not.toBeInTheDocument();

      getInsight.mockRejectedValueOnce(failure);
      await userEvent.click(await retryButton());

      expect(
        await screen.findByText('잠시 후 다시 시도해 주세요.'),
      ).toBeVisible();
      expect(screen.getByRole('alert')).toBeVisible();
    });

    it('대시보드에 다시 들어오면 새로 받는다', async () => {
      const client = await renderFailed();

      cleanup();
      show(client);

      expect(await screen.findByText('7개 담았어요')).toBeVisible();
    });

    it('정리가 끝나 개수가 바뀌면 새로 받는다', async () => {
      const client = await renderFailed();

      await receive(client, summary({ inProgressCount: 0 }));

      expect(await screen.findByText('7개 담았어요')).toBeVisible();
    });

    it('다시 받는 중에 나갔다 돌아와도 인사이트를 보인다', async () => {
      const client = await renderFailed();
      const answer = hold();
      await userEvent.click(await retryButton());

      cleanup();
      await answer();
      show(client);

      expect(await screen.findByText('7개 담았어요')).toBeVisible();
    });
  });

  it('저장물이 0개면 인사이트를 받지 못해도 0개 안내를 보인다', () => {
    renderDashboard(summary({ total: { count: 0 }, categories: [] }), {
      insightFailed: true,
    });

    expect(screen.getByText('아직 담은 정보가 없어요')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  /** 서버에서 현황을 새로 받은 것처럼 바꾼다 */
  const receive = (
    client: ReturnType<typeof renderDashboard>,
    next: ReturnType<typeof summary>,
  ) =>
    act(() =>
      client.fetchQuery({
        queryKey: collectionQueries.summary().queryKey,
        queryFn: () => next,
        staleTime: 0,
      }),
    );
  const listState = (client: ReturnType<typeof renderDashboard>) =>
    client.getQueryState(collectionQueries.list('ALL').queryKey);

  it('정리가 끝나 개수가 바뀌면 인사이트와 목록을 다시 받는다', async () => {
    const client = renderDashboard(summary({ inProgressCount: 1 }));

    await receive(
      client,
      summary({
        inProgressCount: 0,
        categories: [{ ...place, count: 1201 }],
      }),
    );

    expect(await screen.findByText('7개 담았어요')).toBeVisible();
    expect(listState(client)).toMatchObject({ isInvalidated: true });
  });

  it.each([
    { name: '있으면 현황을 바로 다시 받는다', inProgressCount: 1, requests: 1 },
    { name: '없으면 다시 받지 않는다', inProgressCount: 0, requests: 0 },
  ])(
    '다른 화면에 10초 다녀왔을 때 정리 중인 것이 $name',
    ({ inProgressCount, requests }) => {
      const client = renderDashboard(summary({ inProgressCount }));
      cleanup();
      client.setQueryData(
        collectionQueries.summary().queryKey,
        summary({ inProgressCount }),
        { updatedAt: Date.now() - 10_000 },
      );

      show(client);

      expect(getSummary).toHaveBeenCalledTimes(requests);
    },
  );

  it('받은 현황이 그대로면 인사이트와 목록을 다시 받지 않는다', async () => {
    const client = renderDashboard(summary({ inProgressCount: 1 }));

    await receive(client, summary({ inProgressCount: 1 }));

    expect(getInsight).not.toHaveBeenCalled();
    expect(listState(client)).toMatchObject({ isInvalidated: false });
  });
});
