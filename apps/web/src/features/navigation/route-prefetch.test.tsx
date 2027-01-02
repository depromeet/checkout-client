// 잡으려는 실패: 링크 주소에 쿼리 문자열 · 해시가 붙으면 표를 못 찾아 미리 받지 않는 것,
// 미리 받은 전체 목록의 조건이 화면과 달라 쓰지 못하고 로딩 표시가 다시 뜨는 것(#455), 저장물 상세 주소를 못 알아보는 것, 표에 없는 주소 · 이름만 비슷한 주소에서 조회를 부르는 것,
// 이미 받은 조회를 화면이 바뀔 때마다 다시 받는 것,
// 화면이 꺼 둔 조회(담기 메뉴의 한도)를 이미 받은 것으로 보고 건너뛰어 마이페이지의 한도 카드가 늦게 끼어드는 것,
// 미리 받다 실패한 것이 캐시에 남아 그 화면에 들어갔을 때 다시 시도하지 않고 실패 화면이 뜨는 것, 실패한 조회를 화면이 바뀔 때마다 다시 부르는 것,
// 미리 받는 중에 그 화면에 들어가 기다리던 조회를 실패했다고 지워, 화면이 처음부터 다시 받느라 실패 화면이 늦게 뜨는 것
import {
  QueryClientProvider,
  QueryObserver,
  useSuspenseQuery,
  type UseSuspenseQueryOptions,
} from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { collectionQueries } from '@/features/collection/collection-queries';
import { firstItemType, toListConditions } from '@/features/collection/utils';
import { termsAgreementsSchema } from '@/features/member/api/get-terms-agreements.schema';
import { memberQueries } from '@/features/member/member-queries';
import {
  ITEM_DETAIL_PREFETCH,
  prefetchesForHref,
  prefetchOnce,
  ROUTE_PREFETCH,
  routeQuery,
} from '@/features/navigation/route-prefetch';
import { ApiError } from '@/lib/api/api-error';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { collectionItemRoute, ROUTES } from '@/lib/routes';

describe('prefetchesForHref', () => {
  it('표에 있는 주소면 그 화면의 조회', () => {
    expect(prefetchesForHref(ROUTES.collectionAll)).toBe(
      ROUTE_PREFETCH[ROUTES.collectionAll],
    );
  });

  it.each(['?from=all', '#top', '?a=1#top'])(
    '주소 뒤에 %s 가 붙어도 같은 화면으로 본다',
    (suffix) => {
      expect(prefetchesForHref(`${ROUTES.collection}${suffix}`)).toBe(
        ROUTE_PREFETCH[ROUTES.collection],
      );
    },
  );

  it('전체 목록은 화면이 처음 여는 탭과 같은 조건으로 받는다', () => {
    expect(
      prefetchesForHref(ROUTES.collectionAll).map(({ queryKey }) => queryKey),
    ).toEqual([
      collectionQueries.list('ALL', toListConditions(null, firstItemType(null)))
        .queryKey,
    ]);
  });

  it('저장물 상세는 번호와 상관없이 상세의 조회', () => {
    expect(prefetchesForHref(collectionItemRoute(7, 'all'))).toBe(
      ITEM_DETAIL_PREFETCH,
    );
  });

  it.each(['/collection/allx', '/nowhere', '/collection/items', 'toString'])(
    '표에 없는 주소(%s)면 받을 것이 없다',
    (href) => {
      expect(prefetchesForHref(href)).toHaveLength(0);
    },
  );
});

describe('prefetchOnce', () => {
  it('받은 적이 있는 조회는 다시 받지 않는다', () => {
    const queryClient = makeQueryClient();
    queryClient.setQueryData(
      memberQueries.termsAgreements().queryKey,
      termsAgreementsSchema.parse({
        agreements: [
          {
            type: 'AI_TRANSFER',
            required: false,
            version: '1',
            agreed: true,
            agreedAt: '2026-12-12T03:00:00Z',
          },
        ],
      }),
    );

    for (const prefetch of prefetchesForHref(ROUTES.mypagePrivacy))
      prefetchOnce(queryClient, prefetch, new Set());

    expect(queryClient.isFetching()).toBe(0);
  });

  it('미리 받다 실패하면 실패를 캐시에 남기지 않고, 다시 미리 받지도 않는다', async () => {
    const queryClient = makeQueryClient();
    const failing = routeQuery({
      queryKey: ['route-prefetch-test'],
      queryFn: () => Promise.reject(new Error('연결 끊김')),
      retry: false,
    });
    const failed = new Set<string>();

    prefetchOnce(queryClient, failing, failed);
    await vi.waitFor(() => expect(failed.size).toBe(1));

    expect(queryClient.getQueryState(failing.queryKey)).toBeUndefined();
    prefetchOnce(queryClient, failing, failed);
    expect(queryClient.isFetching()).toBe(0);
  });

  describe('화면이 꺼 둔 조회', () => {
    const setup = (queryFn: () => Promise<string>) => {
      const queryClient = makeQueryClient();
      const options = { queryKey: ['disabled-test'], queryFn, retry: false };
      const unsubscribe = new QueryObserver(queryClient, {
        ...options,
        enabled: false,
      }).subscribe(() => {});
      return { queryClient, options, unsubscribe };
    };

    it('받은 적이 없으면 미리 받고, 받는 중 · 받은 뒤에는 다시 받지 않는다', async () => {
      const queryFn = vi.fn(() => Promise.resolve('한도'));
      const { queryClient, options, unsubscribe } = setup(queryFn);
      const prefetch = routeQuery(options);

      prefetchOnce(queryClient, prefetch, new Set());
      prefetchOnce(queryClient, prefetch, new Set());
      await vi.waitFor(() =>
        expect(queryClient.getQueryData(options.queryKey)).toBe('한도'),
      );
      prefetchOnce(queryClient, prefetch, new Set());

      expect(queryFn).toHaveBeenCalledTimes(1);
      unsubscribe();
    });

    it('미리 받다 실패하면 실패를 캐시에 남기지 않는다', async () => {
      const { queryClient, options, unsubscribe } = setup(() =>
        Promise.reject(new Error('연결 끊김')),
      );
      const failed = new Set<string>();

      prefetchOnce(queryClient, routeQuery(options), failed);
      await vi.waitFor(() => expect(failed.size).toBe(1));

      expect(queryClient.getQueryState(options.queryKey)).toBeUndefined();
      unsubscribe();
    });
  });

  describe('지금 화면이 기다리는 조회', () => {
    // 실패 경계가 잡은 오류를 React 가 콘솔에 남긴다 — 기대한 실패라 출력에서 뺀다
    beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));
    afterEach(() => {
      vi.restoreAllMocks();
      window.history.pushState({}, '', '/');
    });

    it('미리 받는 중에 그 화면에 들어가 기다리다 실패하면, 다시 받지 않고 실패 화면이 뜬다', async () => {
      const queryClient = makeQueryClient();
      const rejects: ((error: Error) => void)[] = [];
      const queryFn = vi.fn(
        () =>
          new Promise<never>((_, reject) => {
            rejects.push(reject);
          }),
      );
      const options = {
        queryKey: memberQueries.termsAgreements().queryKey,
        queryFn,
        retry: false,
      } satisfies UseSuspenseQueryOptions;
      function Screen() {
        useSuspenseQuery(options);
        return '내용';
      }

      prefetchOnce(queryClient, routeQuery(options), new Set());
      window.history.pushState({}, '', ROUTES.mypagePrivacy);
      render(
        <QueryClientProvider client={queryClient}>
          <QueryBoundary fallback="불러오는 중" renderError={() => '실패 화면'}>
            <Screen />
          </QueryBoundary>
        </QueryClientProvider>,
      );
      expect(await screen.findByText('불러오는 중')).toBeInTheDocument();
      for (const reject of rejects)
        reject(
          ApiError.fromNetwork(new TypeError('Failed to fetch'), '/api/v1'),
        );

      expect(await screen.findByText('실패 화면')).toBeInTheDocument();
      expect(queryFn).toHaveBeenCalledTimes(1);
    });
  });
});
