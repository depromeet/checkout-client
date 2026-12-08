// 잡으려는 실패: 뒤 요청이 남았는데 앞 요청의 실패를 알리거나, 다른 저장물의 요청 때문에 마지막 실패를 숨기는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { COLLECTION_BOOKMARK_MUTATION_KEY } from '@/features/collection/collection-queries';
import { CollectionBookmarkToast } from '@/features/collection/components/CollectionBookmarkToast';
import { makeQueryClient } from '@/lib/query/get-query-client';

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
});
