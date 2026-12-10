// 잡으려는 실패: 앱 안에서 눌러 들어와 상세를 받는 동안 로딩 없이 빈 화면인 것(#180), 기다리는 동안 뒤로 가기 머리까지 사라지는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionItemDetailScreen } from '@/features/collection/components/CollectionItemDetailScreen';
import { collectionItemNavigation } from '@/features/collection/utils';
import { makeQueryClient } from '@/lib/query/get-query-client';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), replace: vi.fn() }),
}));

describe('CollectionItemDetailScreen', () => {
  it('상세를 받는 동안 뒤로 가기 머리와 로딩을 보인다', () => {
    const client = makeQueryClient();
    // 상세 조회(S-3)가 끝나지 않은 동안을 본다 — 끝나지 않는 조회를 먼저 걸어 두면 화면은 그 조회를 기다린다(흉내 없음, C-35)
    void client.prefetchQuery({
      queryKey: collectionQueries.detail(7).queryKey,
      queryFn: () => new Promise<never>(() => {}),
    });
    render(
      <QueryClientProvider client={client}>
        <CollectionItemDetailScreen
          itemId={7}
          navigation={collectionItemNavigation('dashboard')}
        />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeVisible();
    expect(screen.getByRole('button', { name: '뒤로 가기' })).toBeVisible();
  });
});
