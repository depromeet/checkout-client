// 잡으려는 실패: 탈퇴가 끝나 화면이 바뀔 때, 5분이 지나 캐시에서 지워진 조회를 미리 받아(401) 완료 화면 대신 로그인 화면으로 끌려가는 것,
// 탈퇴에 실패한 회원에게도 미리 받기를 멈추는 것
import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  memberQueries,
  useWithdrawMember,
} from '@/features/member/member-queries';
import { RoutePrefetcher } from '@/features/navigation/components/RoutePrefetcher';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { collectionKeys } from '@/lib/query/item-cache-keys';
import { ROUTES } from '@/lib/routes';

const withdrawMember = vi.fn<() => Promise<void>>();

vi.mock('@/features/member/member-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/member/member-api')>()),
  withdrawMember: () => withdrawMember(),
}));

vi.mock('@/lib/api/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api/session')>()),
  clearSession: () => Promise.resolve(),
}));

let queryClient: QueryClient;

beforeEach(() => {
  withdrawMember.mockReset();
  // 미리 받기가 시작되는지만 본다 — 응답은 오지 않는다
  vi.stubGlobal('fetch', () => new Promise(() => {}));
  queryClient = makeQueryClient();
  queryClient.setQueryData<unknown>(memberQueries.me().queryKey, {
    termsAgreementRequired: false,
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function withdraw() {
  const { result } = renderHook(() => useWithdrawMember(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
  await act(() => result.current.mutateAsync(['OTHER']).catch(() => undefined));
}

/** 컬렉션 링크가 있는 화면을 그리고, 다음 프레임까지 기다린다 */
async function showCollectionLink() {
  render(
    <QueryClientProvider client={queryClient}>
      <a href={ROUTES.collection}>컬렉션</a>
      <RoutePrefetcher />
    </QueryClientProvider>,
  );
  await act(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(resolve);
      }),
  );
}

const isSummaryRequested = () =>
  queryClient.getQueryState(collectionKeys.summary) !== undefined;

describe('RoutePrefetcher', () => {
  it('탈퇴했으면 화면이 바뀌어도 미리 받지 않는다', async () => {
    withdrawMember.mockResolvedValue(undefined);
    await withdraw();
    await showCollectionLink();

    expect(isSummaryRequested()).toBe(false);
  });

  it('탈퇴에 실패했으면 아직 회원이라 미리 받는다', async () => {
    withdrawMember.mockRejectedValue(new Error('연결 끊김'));
    await withdraw();
    await showCollectionLink();

    expect(isSummaryRequested()).toBe(true);
  });
});
