// 잡으려는 실패: 링크 주소에 쿼리 문자열 · 해시가 붙으면 표를 못 찾아 미리 받지 않는 것,
// 저장물 상세 주소를 못 알아보는 것, 표에 없는 주소 · 이름만 비슷한 주소에서 조회를 부르는 것,
// 이미 받은 조회를 화면이 바뀔 때마다 다시 받는 것,
// 미리 받다 실패한 것이 캐시에 남아 그 화면에 들어갔을 때 다시 시도하지 않고 실패 화면이 뜨는 것, 실패한 조회를 화면이 바뀔 때마다 다시 부르는 것
import { describe, expect, it, vi } from 'vitest';

import { termsAgreementsSchema } from '@/features/member/api/get-terms-agreements.schema';
import { memberQueries } from '@/features/member/member-queries';
import {
  ITEM_DETAIL_PREFETCH,
  prefetchesForHref,
  prefetchOnce,
  ROUTE_PREFETCH,
  routeQuery,
} from '@/features/navigation/route-prefetch';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { collectionItemRoute, ROUTES } from '@/lib/routes';

describe('prefetchesForHref', () => {
  it('표에 있는 주소면 그 화면의 조회', () => {
    expect(prefetchesForHref(ROUTES.collectionAll)).toBe(
      ROUTE_PREFETCH[ROUTES.collectionAll],
    );
  });

  it.each(['?from=dashboard', '#top', '?a=1#top'])(
    '주소 뒤에 %s 가 붙어도 같은 화면으로 본다',
    (suffix) => {
      expect(prefetchesForHref(`${ROUTES.collection}${suffix}`)).toBe(
        ROUTE_PREFETCH[ROUTES.collection],
      );
    },
  );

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
});
