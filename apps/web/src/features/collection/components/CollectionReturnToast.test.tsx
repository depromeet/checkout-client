// 잡으려는 실패: 지웠는데 "정보를 삭제했어요." 를 띄우지 않는 것, 실패를 알리지 않는 것,
// 이미 없는 저장물(404)을 실패로 알리는 것, 다른 뮤테이션의 결과에 반응하는 것
import {
  MutationObserver,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { deleteMutationKey } from '@/features/collection/collection-queries';
import { CollectionReturnToast } from '@/features/collection/components/CollectionReturnToast';
import { ApiError } from '@/lib/api/api-error';

function renderToast() {
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <CollectionReturnToast />
    </QueryClientProvider>,
  );
  return client;
}

/** 뮤테이션 캐시에 그 키의 요청을 하나 돌린다 — 화면이 쓰는 훅 대신 결과만 만든다 */
async function runMutation(
  client: QueryClient,
  mutationKey: readonly unknown[],
  mutationFn: () => Promise<null>,
) {
  const observer = new MutationObserver(client, { mutationKey, mutationFn });
  await act(() => observer.mutate().catch(() => null));
}

function apiError(status: number) {
  return new ApiError({
    kind: 'http',
    message: '실패',
    url: '/api/v1/items/7',
    status,
    code: null,
  });
}

describe('CollectionReturnToast', () => {
  it('지우면 "정보를 삭제했어요." 를 띄운다', async () => {
    const client = renderToast();

    await runMutation(client, deleteMutationKey(7), () =>
      Promise.resolve(null),
    );

    expect(screen.getByRole('status')).toHaveTextContent('정보를 삭제했어요.');
  });

  it('실패하면 "삭제에 실패했어요." 를 띄운다', async () => {
    const client = renderToast();

    await runMutation(client, deleteMutationKey(7), () =>
      Promise.reject(apiError(500)),
    );

    expect(screen.getByRole('status')).toHaveTextContent('삭제에 실패했어요.');
  });

  it('이미 없는 저장물(404) · 다른 뮤테이션의 결과는 알리지 않는다', async () => {
    const client = renderToast();

    await runMutation(client, deleteMutationKey(7), () =>
      Promise.reject(apiError(404)),
    );
    await runMutation(client, ['collection', 'bookmark', 7], () =>
      Promise.resolve(null),
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
