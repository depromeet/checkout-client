// 잡으려는 실패: 뒤 요청이 남았는데 앞 요청의 실패를 알리거나, 다른 저장물의 요청 때문에 마지막 실패를 숨기는 것,
// 시안 Toast 공통 규칙(1.5초 + 퇴장 모션)보다 오래 · 짧게 띄우는 것, 새 실패가 와도 앞 실패의 남은 시간에 닫는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { COLLECTION_BOOKMARK_MUTATION_KEY } from '@/features/collection/collection-queries';
import { CollectionBookmarkToast } from '@/features/collection/components/CollectionBookmarkToast';
import { makeQueryClient } from '@/lib/query/get-query-client';

// 시안 Toast 공통 규칙 — 1.5초 보이고 퇴장 160ms
const TOAST_DURATION_MS = 1500;
const TOAST_EXIT_MS = 160;

/** 컬렉션 전체 북마크 실패를 듣는 토스트를 그리고, 저장물 하나의 북마크 요청을 실패시키는 함수를 돌려준다 */
function renderListToast() {
  const client = makeQueryClient();
  render(
    <QueryClientProvider client={client}>
      <CollectionBookmarkToast itemId={null} />
    </QueryClientProvider>,
  );
  return async (itemId: number) => {
    const mutation = client.getMutationCache().build(client, {
      mutationKey: [...COLLECTION_BOOKMARK_MUTATION_KEY, itemId],
      scope: { id: String(itemId) },
      mutationFn: () => Promise.reject(new Error('북마크 요청 실패')),
    });
    await act(async () => {
      void mutation.execute(true).catch(() => {});
      await vi.advanceTimersByTimeAsync(0);
    });
  };
}

async function passTime(ms: number) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

afterEach(() => {
  vi.useRealTimers();
});

describe('CollectionBookmarkToast', () => {
  it('같은 저장물의 마지막 요청이 실패했을 때만 알린다', async () => {
    const client = makeQueryClient();
    const cache = client.getMutationCache();
    const buildMutation = (
      itemId: number,
      mutationFn: (bookmarked: boolean) => Promise<void>,
    ) =>
      cache.build(client, {
        mutationKey: [...COLLECTION_BOOKMARK_MUTATION_KEY, itemId],
        scope: { id: String(itemId) },
        mutationFn,
      });
    const failure = new Error('북마크 요청 실패');
    const lastRequest = Promise.withResolvers<void>();
    const otherRequest = Promise.withResolvers<void>();
    const first = buildMutation(7, () => Promise.reject(failure));
    const last = buildMutation(7, () => lastRequest.promise);
    const other = buildMutation(8, () => otherRequest.promise);

    render(
      <QueryClientProvider client={client}>
        <CollectionBookmarkToast itemId={null} />
      </QueryClientProvider>,
    );

    await act(async () => {
      const firstResult = first.execute(true).catch((error: unknown) => error);
      void last.execute(false).catch(() => {});
      void other.execute(true);
      await firstResult;
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    await act(async () => {
      lastRequest.reject(failure);
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      '북마크를 해제하지 못했어요.',
    );
    await act(async () => {
      otherRequest.resolve();
    });
  });

  it('1.5초 보이고 퇴장 모션이 끝나면 닫는다', async () => {
    vi.useFakeTimers();
    const failBookmark = renderListToast();

    await failBookmark(7);
    expect(screen.getByRole('status')).toHaveTextContent(
      '북마크하지 못했어요.',
    );

    await passTime(TOAST_DURATION_MS);
    expect(screen.getByRole('status')).toBeInTheDocument();

    await passTime(TOAST_EXIT_MS);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('새 실패가 오면 처음부터 다시 센다', async () => {
    vi.useFakeTimers();
    const failBookmark = renderListToast();

    await failBookmark(7);
    await passTime(TOAST_DURATION_MS - 500);
    await failBookmark(8);

    // 앞 실패대로 셌다면 이미 닫혔을 때를 지나 새 실패의 1.5초까지 보인다
    await passTime(TOAST_DURATION_MS);
    expect(screen.getByRole('status')).toBeInTheDocument();

    await passTime(TOAST_EXIT_MS);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
