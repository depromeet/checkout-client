// 잡으려는 실패: 컬렉션 현황을 받는 동안 머리줄 아래가 로딩 없이 빈 화면인 것(#272)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import CollectionPage from '@/app/collection/page';
import { collectionQueries } from '@/features/collection/collection-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';

describe('CollectionPage', () => {
  it('현황을 받는 동안 머리줄과 로딩을 보인다', () => {
    const client = makeQueryClient();
    // 현황 조회가 끝나지 않은 동안을 본다 — 끝나지 않는 조회를 먼저 걸어 두면 화면은 그 조회를 기다린다(흉내 없음, C-35)
    void client.prefetchQuery({
      queryKey: collectionQueries.summary().queryKey,
      queryFn: () => new Promise<never>(() => {}),
    });
    render(
      <QueryClientProvider client={client}>
        <CollectionPage />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    expect(screen.getByRole('link', { name: '마이페이지' })).toBeVisible();
  });
});
