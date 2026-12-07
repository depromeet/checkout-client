// 잡으려는 실패: 저장물 0개인데 이동 버튼이 전체 목록으로 가거나, 대체 그래픽 칸이 상세로 가는 링크가 되거나,
// 현황 카드가 다른 목록으로 가는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { getItemSummarySchema } from '@/features/collection/api/get-item-summary.schema';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionDashboardContent } from '@/features/collection/components/CollectionDashboardContent';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { ROUTES } from '@/lib/routes';

const NOW = new Date(2026, 11, 7, 9, 0);

const card = (itemId: number, title: string) => ({
  itemId,
  cardType: 'A' as const,
  title,
  thumbnailUrl: null,
  platform: 'BLOG' as const,
  platformName: '블로그',
  savedAt: '2026-12-06T03:00:00Z',
  memo: null,
  confirmed: false,
  bookmarked: false,
});

function summary(input: Partial<z.input<typeof getItemSummarySchema>>) {
  return getItemSummarySchema.parse({
    unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrls: [] },
    total: { count: 0 },
    bookmarked: { count: 0 },
    recent: [],
    ...input,
  });
}

function renderContent(data: ReturnType<typeof summary>) {
  const { queryKey } = collectionQueries.summary();
  const client = makeQueryClient();
  client.setQueryDefaults(queryKey, { staleTime: Infinity });
  client.setQueryData(queryKey, data, {
    updatedAt: NOW.getTime(),
  });
  render(
    <QueryClientProvider client={client}>
      <CollectionDashboardContent />
    </QueryClientProvider>,
  );
}

describe('CollectionDashboardContent', () => {
  it('현황 카드는 개수를 보여 주고 누르면 각 목록으로 간다', () => {
    renderContent(
      summary({
        unconfirmed: { count: 12, lastSavedAt: null, thumbnailUrls: [] },
        total: { count: 48 },
        bookmarked: { count: 8 },
      }),
    );
    const cards = within(screen.getByRole('navigation', { name: '현황' }));

    expect(cards.getByRole('link', { name: /미확인.*12/ })).toHaveAttribute(
      'href',
      ROUTES.collectionUnconfirmed,
    );
    expect(cards.getByRole('link', { name: /전체.*48/ })).toHaveAttribute(
      'href',
      ROUTES.collectionAll,
    );
    expect(cards.getByRole('link', { name: /북마크.*8/ })).toHaveAttribute(
      'href',
      ROUTES.collectionBookmarked,
    );
  });

  it('저장물이 4개보다 적으면 저장물만 상세로 가는 링크이고, 이동 버튼은 전체 목록으로 간다', () => {
    renderContent(
      summary({
        total: { count: 2 },
        recent: [card(7, '성수 카페 투어'), card(6, 'UX 트렌드 요약')],
      }),
    );
    const shelf = within(
      screen.getByRole('region', { name: '최근 담아둔 정보' }),
    );

    expect(shelf.getAllByRole('link')).toHaveLength(2);
    expect(shelf.getByRole('link', { name: /성수 카페 투어/ })).toHaveAttribute(
      'href',
      '/collection/items/7',
    );
    expect(
      screen.getByRole('link', { name: '최근 저장물로 이동(전체보기)' }),
    ).toHaveAttribute('href', ROUTES.collectionAll);
    expect(screen.queryByText('관심사로 채워볼까요?')).not.toBeInTheDocument();
  });

  it('저장물이 0개면 안내를 띄우고 이동 버튼은 정보 가져오기로 바뀌어 가져오기 탭으로 간다', () => {
    renderContent(summary({}));

    expect(screen.getByText('관심사로 채워볼까요?')).toBeInTheDocument();
    expect(
      within(
        screen.getByRole('region', { name: '최근 담아둔 정보' }),
      ).queryAllByRole('link'),
    ).toHaveLength(0);
    expect(screen.getByRole('link', { name: '정보 가져오기' })).toHaveAttribute(
      'href',
      ROUTES.import,
    );
    expect(
      screen.queryByRole('link', { name: '최근 저장물로 이동(전체보기)' }),
    ).not.toBeInTheDocument();
  });

  it('플랫폼명과 메모가 없는 링크 저장물에도 접근성 이름을 붙인다', () => {
    renderContent(
      summary({
        total: { count: 1 },
        recent: [
          {
            ...card(7, ''),
            cardType: 'C',
            title: null,
            platformName: null,
          },
        ],
      }),
    );

    expect(screen.getByRole('link', { name: '저장물 상세' })).toHaveAttribute(
      'href',
      '/collection/items/7',
    );
  });

  it('미확인 카드에 가장 최근 미확인 저장 시점을 보여 준다', () => {
    renderContent(
      summary({
        unconfirmed: {
          count: 3,
          lastSavedAt: new Date(2026, 11, 6, 22, 0).toISOString(),
          thumbnailUrls: [],
        },
        total: { count: 3 },
      }),
    );

    expect(screen.getByText('어제 저장')).toBeInTheDocument();
  });
});
