// 잡으려는 실패: 저장물 개수와 진열 칸이 틀리거나, 현황 카드 · 이동 버튼이 다른 목록으로 가거나, 대체 그래픽 칸이 상세로 연결되는 것,
// 썸네일을 불러오지 못한 칸이 빈 상자로 남는 것, 미확인 카드에 썸네일이 안 들어가거나 실패한 썸네일이 남는 것,
// 진열대 + 칸이 담기 메뉴를 열지 않거나 0개 화면에 옛 가져오기 화면으로 가는 버튼이 남거나(#419), 같은 이름 버튼이 화면 낭독기에 여러 번 읽히거나, 미확인 카드에 시안에 없는 저장 시점이 보이는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { CollectionDashboardContent } from '@/features/collection/components/CollectionDashboardContent';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { ROUTES } from '@/lib/routes';

// jsdom 은 dialog 의 showModal 이 없다 — open 속성만 바꾸는 흉내로 채운다
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
});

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
    unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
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
      <CollectionAddMenuRequest>
        <CollectionAddMenu hideUnfinished={false}>
          <CollectionDashboardContent />
        </CollectionAddMenu>
      </CollectionAddMenuRequest>
    </QueryClientProvider>,
  );
}

const shelfRegion = () =>
  screen.getByRole('region', { name: '최근 담아둔 정보' });
/** 진열대의 + 버튼 전부 — 화면 낭독기에서 뺀 버튼은 역할로 찾을 수 없어 요소로 찾는다 */
const shelfButtons = () => Array.from(shelfRegion().querySelectorAll('button'));

describe('CollectionDashboardContent', () => {
  it('현황 카드는 개수를 보여 주고 누르면 각 목록으로 간다', () => {
    renderContent(
      summary({
        unconfirmed: { count: 12, lastSavedAt: null, thumbnailUrl: null },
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

  it('저장물 2개는 상세로 가고, 다음 빈 칸 하나만 담기 메뉴를 열고, 이동 버튼은 전체 목록으로 간다', () => {
    renderContent(
      summary({
        total: { count: 2 },
        recent: [card(7, '성수 카페 투어'), card(6, 'UX 트렌드 요약')],
      }),
    );
    const shelf = within(shelfRegion());

    expect(shelf.getAllByRole('listitem')).toHaveLength(4);
    expect(shelf.getByText('성수 카페 투어')).toBeInTheDocument();
    expect(shelf.getByText('UX 트렌드 요약')).toBeInTheDocument();
    expect(shelf.getAllByRole('link')).toHaveLength(2);
    expect(shelf.getByRole('link', { name: /성수 카페 투어/ })).toHaveAttribute(
      'href',
      '/collection/items/7?from=dashboard',
    );
    expect(screen.getByRole('link', { name: '전체보기' })).toHaveAttribute(
      'href',
      ROUTES.collectionAll,
    );
    expect(screen.queryByText('관심사로 채워볼까요?')).not.toBeInTheDocument();

    fireEvent.click(shelf.getByRole('button', { name: '정보 가져오기' }));
    expect(
      screen.getByRole('dialog', { name: '담기 메뉴' }),
    ).toBeInTheDocument();
  });

  it('저장물이 0개면 안내를 띄우고, 진열 4칸에 + 를 두되 화면 낭독기에는 첫 칸만 읽힌다', () => {
    renderContent(summary({}));

    expect(screen.getByText('관심사로 채워볼까요?')).toBeInTheDocument();
    expect(shelfButtons()).toHaveLength(4);
    // 같은 이름 버튼이 여러 번 들리지 않게 첫 칸 밖은 화면 낭독기 · Tab 순서에서 뺀다
    for (const button of shelfButtons().slice(1)) {
      expect(button).toHaveAttribute('aria-hidden', 'true');
      expect(button).toHaveAttribute('tabindex', '-1');
    }
    expect(
      screen.getAllByRole('button', { name: '정보 가져오기' }),
    ).toHaveLength(1);
    // 담기는 + 로만 한다 — 진열대 아래에는 이동 버튼을 두지 않는다
    expect(
      screen.queryByRole('link', { name: /정보 가져오기|전체보기/ }),
    ).not.toBeInTheDocument();
  });

  it.each([
    { where: '첫 칸', position: 0 },
    { where: '화면 낭독기에서 뺀 칸', position: 1 },
  ])(
    '저장물이 0개일 때 $where 의 + 를 누르면 담기 메뉴를 연다',
    ({ position }) => {
      renderContent(summary({}));

      fireEvent.click(shelfButtons()[position]);

      expect(
        screen.getByRole('dialog', { name: '담기 메뉴' }),
      ).toBeInTheDocument();
    },
  );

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
    const shelf = shelfRegion();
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

  it('미확인 카드에는 최근 저장 시점을 보이지 않는다(시안 3657:9825)', () => {
    renderContent(
      summary({
        unconfirmed: {
          count: 3,
          lastSavedAt: '2026-12-07T06:00:00Z',
          thumbnailUrl: null,
        },
        total: { count: 3 },
      }),
    );

    expect(screen.queryByText(/저장$/)).not.toBeInTheDocument();
  });

  it('미확인 카드 폴더에 썸네일이 있는 최근 미확인 저장물 1개를 넣고, 불러오지 못하면 빈 폴더로 돌아간다', () => {
    renderContent(
      summary({
        unconfirmed: {
          count: 2,
          lastSavedAt: null,
          thumbnailUrl: 'https://img.example.com/2.png',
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
