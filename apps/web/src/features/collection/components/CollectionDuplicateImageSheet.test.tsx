// 잡으려는 실패: 정리 중인 저장물인데 [보러가기]가 상세로 가는 것, 정리가 끝났는데 목록으로 가는 것, 들어온 곳이 중복 안내로 남지 않는 것
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getItemStatusesSchema } from '@/features/collection/api/get-item-statuses.schema';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionDuplicateImageSheet } from '@/features/collection/components/CollectionDuplicateImageSheet';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// jsdom 은 dialog 의 showModal 이 없다
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
});

describe('CollectionDuplicateImageSheet', () => {
  it.each([
    ['PROCESSING', '/collection/all'],
    ['DONE', '/collection/items/7?from=duplicate'],
  ])('정리 상태가 %s 면 [보러가기]는 %s 로 간다', (processStatus, href) => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity, retry: false } },
    });
    queryClient.setQueryData(
      collectionQueries.statuses([7]).queryKey,
      getItemStatusesSchema.parse({
        items: [
          {
            itemId: 7,
            cardType: 'A',
            title: '부산 맛집',
            thumbnailUrl: null,
            platform: 'OTHER',
            platformName: null,
            savedAt: '2026-12-24T03:00:00Z',
            memo: null,
            confirmed: true,
            bookmarked: false,
            processStatus,
          },
        ],
        attentionCount: 0,
      }),
    );
    render(
      <QueryClientProvider client={queryClient}>
        <CollectionDuplicateImageSheet
          image={{ itemId: 7, previewUrl: 'blob:http://localhost/preview' }}
          onClose={() => {}}
        />
      </QueryClientProvider>,
    );
    expect(screen.getByText('부산 맛집')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '보러가기' })).toHaveAttribute(
      'href',
      href,
    );
  });
});
