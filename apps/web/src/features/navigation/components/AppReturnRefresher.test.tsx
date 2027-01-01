// 잡으려는 실패: 공유 시트에서 담거나 동의하고 앱으로 돌아왔는데 1분 안에 받은 옛 값이 그대로 쓰이는 것(#519),
// 탈퇴 완료 화면으로 돌아왔을 때 내 정보를 다시 받아(401) 로그인 화면으로 끌려가는 것, 다른 앱 메시지에도 다시 받는 것,
// iPhone 에서 화면이 다시 보이며 방금 받은 값을 신호가 왔다고 한 번 더 받는 것
import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  memberQueries,
  useWithdrawMember,
} from '@/features/member/member-queries';
import { AppReturnRefresher } from '@/features/navigation/components/AppReturnRefresher';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { collectionKeys, importKeys } from '@/lib/query/item-cache-keys';

const withdrawMember = vi.fn<() => Promise<void>>();

vi.mock('@/features/member/member-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/member/member-api')>()),
  withdrawMember: () => withdrawMember(),
}));

vi.mock('@/lib/api/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api/session')>()),
  clearSession: () => Promise.resolve(),
}));

const CHANGED_KEYS = [
  collectionKeys.summary,
  collectionKeys.list('ALL'),
  collectionKeys.attentions,
  importKeys.limits,
  memberQueries.termsAgreements().queryKey,
  memberQueries.me().queryKey,
];
const UNCHANGED_KEY = collectionKeys.detail(1);

let queryClient: QueryClient;

beforeEach(() => {
  withdrawMember.mockReset();
  queryClient = makeQueryClient();
  // 값은 읽지 않는다 — 앱을 나가기 전에 받았고 아직 1분이 안 된 것으로만 둔다
  for (const key of [...CHANGED_KEYS, UNCHANGED_KEY])
    queryClient.setQueryData<unknown>(
      key,
      {},
      { updatedAt: Date.now() - 30_000 },
    );
  render(
    <QueryClientProvider client={queryClient}>
      <AppReturnRefresher />
    </QueryClientProvider>,
  );
});

afterEach(() => {
  Reflect.deleteProperty(window, 'CheckOutBridge');
});

/** 셸이 웹뷰에서 부르는 것처럼 받는 쪽을 부른다 */
function receiveFromApp(type: string) {
  const receiver: unknown = Reflect.get(window, 'CheckOutBridge');
  if (typeof receiver !== 'object' || receiver === null)
    throw new Error('받는 쪽이 없다');
  act(() => {
    Reflect.apply(Reflect.get(receiver, 'receive'), receiver, [
      JSON.stringify({ type }),
    ]);
  });
}

function isInvalidated(key: readonly unknown[]) {
  const state = queryClient.getQueryState(key);
  if (state === undefined) throw new Error('심은 조회가 없다');
  return state.isInvalidated;
}

async function withdraw() {
  const { result } = renderHook(() => useWithdrawMember(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
  await act(() => result.current.mutateAsync(['OTHER']).catch(() => undefined));
}

describe('AppReturnRefresher', () => {
  it('앱으로 돌아오면 저장물 현황 · 목록 · 한도 · 동의 상태 · 내 정보를 다시 받게 하고, 상세는 그대로 둔다', () => {
    receiveFromApp('APP_ACTIVE');

    expect(CHANGED_KEYS.map(isInvalidated)).toEqual(
      CHANGED_KEYS.map(() => true),
    );
    expect(isInvalidated(UNCHANGED_KEY)).toBe(false);
  });

  it('돌아오며 방금 받은 값은 한 번 더 받지 않고, 나머지만 다시 받게 한다', () => {
    queryClient.setQueryData<unknown>(collectionKeys.summary, {});
    receiveFromApp('APP_ACTIVE');

    expect(isInvalidated(collectionKeys.summary)).toBe(false);
    expect(isInvalidated(importKeys.limits)).toBe(true);
  });

  it('다른 메시지에는 다시 받지 않는다', () => {
    receiveFromApp('OPEN_LINK_FAILED');

    expect(CHANGED_KEYS.some(isInvalidated)).toBe(false);
  });

  it('탈퇴했으면 돌아와도 다시 받지 않는다', async () => {
    withdrawMember.mockResolvedValue(undefined);
    await withdraw();
    receiveFromApp('APP_ACTIVE');

    expect(CHANGED_KEYS.some(isInvalidated)).toBe(false);
  });

  it('탈퇴에 실패했으면 아직 회원이라 다시 받는다', async () => {
    withdrawMember.mockRejectedValue(new Error('연결 끊김'));
    await withdraw();
    receiveFromApp('APP_ACTIVE');

    expect(isInvalidated(memberQueries.me().queryKey)).toBe(true);
  });
});
