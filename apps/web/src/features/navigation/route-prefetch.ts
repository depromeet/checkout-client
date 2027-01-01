import {
  type FetchInfiniteQueryOptions,
  type FetchQueryOptions,
  hashKey,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';

import { chatQueries } from '@/features/chat/chat-queries';
import { collectionQueries } from '@/features/collection/collection-queries';
import { importQueries } from '@/features/import/import-queries';
import { memberQueries } from '@/features/member/member-queries';
import { itemQueries } from '@/lib/query/item-queries';
import { COLLECTION_ITEM_PATH_PREFIX, ROUTES } from '@/lib/routes';

// 경로 → 그 화면이 처음 그릴 때 기다리는 조회 표 (C-68).
// 처음 가는 화면은 그려진 뒤에야 조회를 시작해 로딩 표시가 뜨고, React 는 한 번 띄운 로딩 표시를 최소 300ms 둔다 —
// 서버가 빨라도 0.3초가 걸린다. 그래서 그 화면으로 가는 링크가 화면에 나오면 여기 적힌 조회를 미리 받아 둔다(`RoutePrefetcher`).
// 화면을 새로 만들거나 화면의 첫 조회를 바꾸면 이 표도 같이 고친다. 경로 상수(`ROUTES`)에 더한 경로가 표에 없으면 타입 검사가 막는다.

/** 미리 받을 조회 하나 */
export interface RoutePrefetch {
  queryKey: QueryKey;
  fetch: (queryClient: QueryClient) => Promise<void>;
}

export function routeQuery<
  TQueryFnData,
  TError,
  TData,
  TQueryKey extends QueryKey,
>(
  options: FetchQueryOptions<TQueryFnData, TError, TData, TQueryKey>,
): RoutePrefetch {
  return {
    queryKey: options.queryKey,
    fetch: (queryClient) => queryClient.prefetchQuery(options),
  };
}

/** 이어 불러오는 목록 — 첫 쪽만 받는다 */
export function routeInfiniteQuery<
  TQueryFnData,
  TError,
  TData,
  TQueryKey extends QueryKey,
  TPageParam,
>(
  options: FetchInfiniteQueryOptions<
    TQueryFnData,
    TError,
    TData,
    TQueryKey,
    TPageParam
  >,
): RoutePrefetch {
  return {
    queryKey: options.queryKey,
    fetch: (queryClient) => queryClient.prefetchInfiniteQuery(options),
  };
}

/**
 * 받은 적이 없는 조회만 미리 받는다 — 받는 중 · 받은 것은 건너뛰어, 화면이 바뀔 때마다 불러도 요청이 늘지 않는다.
 * 꺼 둔 조회(`enabled: false`, 담기 메뉴의 한도)는 받은 적이 없어도 캐시에 자리가 있어, 자리가 있는지로 가리지 않는다.
 * 실패하면 캐시에서 지운다 — 실패가 남아 있으면 그 화면에 들어갔을 때 조회가 다시 시도하지 않고 곧바로 실패 화면을 그린다
 * (React Query 는 경계가 다시 시도를 누르기 전에는 실패한 조회를 화면이 붙을 때 다시 받지 않는다).
 * 지우면 화면이 평소처럼 직접 받고, 그때의 실패는 화면의 경계가 보인다. 그 조회를 보고 있는 화면이 있으면 지우지 않는다(꺼 둔 조회는 빼고).
 * 지금 화면이 기다리는 조회도 지우지 않는다 — 미리 받는 중에 그 화면에 들어온 것이라, 지우면 화면이 처음부터 다시 받아 실패 화면이 늦게 뜬다.
 * 기다리는(로딩 표시 중인) 화면은 관찰자 수에 잡히지 않아 주소로 가린다.
 * 실패한 키는 `failed` 에 적어 다시 미리 받지 않는다 — 부르는 쪽이 들고 있는 동안
 */
export function prefetchOnce(
  queryClient: QueryClient,
  { queryKey, fetch }: RoutePrefetch,
  failed: Set<string>,
) {
  const hash = hashKey(queryKey);
  if (failed.has(hash)) return;
  const state = queryClient.getQueryState(queryKey);
  if (
    state !== undefined &&
    (state.status !== 'pending' || state.fetchStatus !== 'idle')
  )
    return;
  void fetch(queryClient).then(() => {
    const query = queryClient.getQueryCache().find({ queryKey, exact: true });
    if (
      query === undefined ||
      query.state.status !== 'error' ||
      query.isActive() ||
      prefetchesForHref(window.location.pathname).some(
        (current) => hashKey(current.queryKey) === hash,
      )
    )
      return;
    failed.add(hash);
    queryClient.removeQueries({ queryKey, exact: true });
  });
}

type StaticRoute = (typeof ROUTES)[keyof typeof ROUTES];

/** 미리 받을 조회가 없는 화면 — 조회가 없거나, 들여보낼 때 이미 받은 내 정보(A-5)만 쓴다 */
const NONE: readonly RoutePrefetch[] = [];

/**
 * 주소가 정해진 화면의 표. 빠뜨린 것과 구별되게, 미리 받을 것이 없는 화면도 `NONE` 으로 적는다.
 * 내 정보(A-5)는 화면 입구(`MemberGate`)가 받아 두어 적지 않는다
 */
export const ROUTE_PREFETCH: Record<StaticRoute, readonly RoutePrefetch[]> = {
  // 저장물이 있는지 보고 채팅 · 컬렉션으로 보낸다(`FirstScreenRedirect`)
  [ROUTES.home]: [routeInfiniteQuery(chatQueries.current())],
  [ROUTES.chat]: [routeInfiniteQuery(chatQueries.current())],
  [ROUTES.collection]: [
    routeQuery(collectionQueries.summary()),
    routeQuery(collectionQueries.insight()),
  ],
  // 처음 여는 링크 탭의 목록. 카테고리를 고른 목록은 주소의 값에 따라 달라져 적지 않는다(C-68)
  [ROUTES.collectionAll]: [
    routeInfiniteQuery(collectionQueries.list('ALL', { itemType: 'LINK' })),
  ],
  [ROUTES.collectionBookmarked]: [
    routeInfiniteQuery(collectionQueries.list('BOOKMARKED')),
  ],
  // 두 묶음. 남은 횟수는 기다리는 조회는 아니지만 받아 두면 "오늘 N회 남음"이 늦게 끼어들지 않는다
  [ROUTES.collectionAttention]: [
    routeInfiniteQuery(collectionQueries.attention('RETRY')),
    routeInfiniteQuery(collectionQueries.attention('MEMO')),
    routeQuery(itemQueries.limits()),
  ],
  [ROUTES.collectionSaving]: [routeQuery(importQueries.currentBatch())],
  // 링크 고르기의 남은 개수 — 기다리는 조회는 아니지만 받아 두면 늦게 끼어들지 않는다
  [ROUTES.bulkImport]: [routeQuery(itemQueries.limits())],
  [ROUTES.bulkImportKakaoTalk]: [routeQuery(itemQueries.limits())],
  // 조회가 없는 가이드 화면
  [ROUTES.bulkImportKakaoTalkGuide]: NONE,
  [ROUTES.bulkImportBrowserGuide]: NONE,
  [ROUTES.bulkImportNotionGuide]: NONE,
  [ROUTES.login]: NONE,
  // 가입 동의와 다시 동의를 가르는 동의 상태
  [ROUTES.signupConsent]: [routeQuery(memberQueries.termsAgreements())],
  [ROUTES.signupWithdraw]: NONE,
  // 이번 주 저장 한도 카드 — 기다리는 조회는 아니지만 받아 두면 카드가 늦게 끼어들지 않는다
  [ROUTES.mypage]: [routeQuery(itemQueries.limits())],
  [ROUTES.mypageAccount]: NONE,
  [ROUTES.mypagePrivacy]: [routeQuery(memberQueries.termsAgreements())],
  [ROUTES.mypageWithdraw]: NONE,
  [ROUTES.terms]: NONE,
  [ROUTES.privacyPolicy]: NONE,
  [ROUTES.privacyPolicyPrevious]: NONE,
  [ROUTES.aiConsent]: [routeQuery(memberQueries.termsAgreements())],
};

/**
 * 저장물 상세 — 주소에 저장물 번호가 있어 표 밖에 둔다. 번호와 상관없는 조회만 받는다.
 * 상세 자체(S-3)는 목록에 보이는 저장물마다 요청이 나가 서버 부담을 본 뒤에 정한다(#443)
 */
export const ITEM_DETAIL_PREFETCH: readonly RoutePrefetch[] = [
  routeQuery(collectionQueries.categories()),
];

function isStaticRoute(path: string): path is StaticRoute {
  return Object.hasOwn(ROUTE_PREFETCH, path);
}

/** 링크 주소(`href`)가 여는 화면이 미리 받을 조회. 쿼리 문자열 · 해시는 떼고 본다. 표에 없는 주소면 빈 배열 */
export function prefetchesForHref(href: string): readonly RoutePrefetch[] {
  const end = href.search(/[?#]/);
  const path = end === -1 ? href : href.slice(0, end);
  if (isStaticRoute(path)) return ROUTE_PREFETCH[path];
  if (path.startsWith(COLLECTION_ITEM_PATH_PREFIX)) return ITEM_DETAIL_PREFETCH;
  return NONE;
}
