// 잡으려는 실패: 저장물 개수와 진열 칸이 틀리거나, 현황 카드 · 이동 버튼이 다른 목록으로 가거나, 대체 그래픽 칸이 상세로 연결되는 것,
// 썸네일을 불러오지 못한 칸이 빈 상자로 남는 것, 미확인 카드에 썸네일이 안 들어가거나 실패한 썸네일이 남는 것,
// 진열대 + 칸이 가져오기 탭으로 가지 않거나, 같은 이름 링크가 화면 낭독기에 여러 번 읽히거나, 한국 자정 이후에도 저장 시점이 그대로인 것
import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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

  it('저장물 2개는 상세로, 다음 빈 칸 하나만 가져오기 탭으로 가고, 이동 버튼은 전체 목록으로 간다', () => {
    renderContent(
      summary({
        total: { count: 2 },
        recent: [card(7, '성수 카페 투어'), card(6, 'UX 트렌드 요약')],
      }),
    );
    const shelf = within(
      screen.getByRole('region', { name: '최근 담아둔 정보' }),
    );

    expect(shelf.getAllByRole('listitem')).toHaveLength(4);
    expect(shelf.getByText('성수 카페 투어')).toBeInTheDocument();
    expect(shelf.getByText('UX 트렌드 요약')).toBeInTheDocument();
    expect(shelf.getAllByRole('link')).toHaveLength(3);
    expect(shelf.getByRole('link', { name: /성수 카페 투어/ })).toHaveAttribute(
      'href',
      '/collection/items/7?from=dashboard',
    );
    expect(shelf.getByRole('link', { name: '정보 가져오기' })).toHaveAttribute(
      'href',
      ROUTES.import,
    );
    expect(
      screen.getByRole('link', { name: '최근 저장물로 이동(전체보기)' }),
    ).toHaveAttribute('href', ROUTES.collectionAll);
    expect(screen.queryByText('관심사로 채워볼까요?')).not.toBeInTheDocument();
  });

  it('저장물이 0개면 안내를 띄우고, 진열 4칸과 이동 버튼 모두 가져오기 탭으로 가되 화면 낭독기에는 첫 칸과 이동 버튼만 읽힌다', () => {
    renderContent(summary({}));

    expect(screen.getByText('관심사로 채워볼까요?')).toBeInTheDocument();
    const shelf = screen.getByRole('region', { name: '최근 담아둔 정보' });
    // 마우스 · 터치로는 + 칸 넷 모두 누를 수 있다 — 화면 낭독기에서 뺀 링크는 역할로 찾을 수 없어 요소로 센다
    const shelfLinks = Array.from(shelf.querySelectorAll('a'));
    expect(shelfLinks).toHaveLength(4);
    for (const link of shelfLinks) {
      expect(link).toHaveAttribute('href', ROUTES.import);
    }
    // 같은 이름 링크가 여러 번 들리지 않게 첫 칸 밖은 화면 낭독기 · Tab 순서에서 뺀다
    for (const link of shelfLinks.slice(1)) {
      expect(link).toHaveAttribute('aria-hidden', 'true');
      expect(link).toHaveAttribute('tabindex', '-1');
    }
    // 첫 칸 + 아래 이동 버튼
    const links = screen.getAllByRole('link', { name: '정보 가져오기' });
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).toHaveAttribute('href', ROUTES.import);
    }
    expect(
      screen.queryByRole('link', { name: '최근 저장물로 이동(전체보기)' }),
    ).not.toBeInTheDocument();
  });

  it('썸네일을 불러오지 못하면 그 칸은 폴더 대체 그래픽으로 바뀐다', () => {
    renderContent(
      summary({
        total: { count: 1 },
        recent: [
          {
            ...card(7, '성수 카페 투어'),
            thumbnailUrl: 'https://example.com/thumb.jpg',
          },
        ],
      }),
    );
    const shelf = screen.getByRole('region', { name: '최근 담아둔 정보' });
    const thumbnail = shelf.querySelector(
      'img[src="https://example.com/thumb.jpg"]',
    );
    expect(thumbnail).not.toBeNull();

    if (thumbnail !== null) fireEvent.error(thumbnail);

    expect(
      shelf.querySelector('img[src="https://example.com/thumb.jpg"]'),
    ).toBeNull();
    // 대체 그래픽은 테스트에서 data URI 로 들어와 파일 이름으로 찾을 수 없다 — 폴더 그래픽의 고정 크기(133×116)로 찾는다
    expect(
      shelf.querySelector('img[width="133"][height="116"]'),
    ).not.toBeNull();
  });

  it('미확인 카드 저장 시점은 화면을 열어 둬도 한국 자정에 바뀐다', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-07T23:59:59+09:00'));
      renderContent(
        summary({
          unconfirmed: {
            count: 3,
            // 서버는 UTC 로 준다 — 한국 시간 12/7 15:00
            lastSavedAt: '2026-12-07T06:00:00Z',
            thumbnailUrls: [],
          },
          total: { count: 3 },
        }),
      );

      expect(screen.getByText('오늘 저장')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.getByText('1일 전 저장')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('미확인 카드 폴더에 썸네일이 있는 최근 미확인 저장물 1개를 넣고, 불러오지 못하면 빈 폴더로 돌아간다', () => {
    renderContent(
      summary({
        unconfirmed: {
          count: 2,
          lastSavedAt: null,
          thumbnailUrls: [null, 'https://img.example.com/2.png'],
        },
        total: { count: 2 },
      }),
    );
    const cards = screen.getByRole('navigation', { name: '현황' });
    const thumbnail = cards.querySelector(
      'img[src="https://img.example.com/2.png"]',
    );
    expect(thumbnail).not.toBeNull();

    if (thumbnail !== null) fireEvent.error(thumbnail);

    expect(
      cards.querySelector('img[src="https://img.example.com/2.png"]'),
    ).toBeNull();
    // 빈 폴더는 꾸밈이라 역할 · 이름이 없고 테스트에서 data URI 로 들어온다 — 빈 폴더 에셋의 고정 크기(134×106)로 찾는다
    expect(
      cards.querySelector('img[width="134"][height="106"]'),
    ).not.toBeNull();
  });
});
