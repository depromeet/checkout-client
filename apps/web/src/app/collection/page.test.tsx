// 잡으려는 실패: 컬렉션 현황을 받는 동안 머리줄 아래가 틀 없이 빈 화면이거나 이미 아는 이름까지 비는 것(#272 · INSIGHT-01),
// 눌러도 반응이 없는 담기 버튼이 운영에 나가거나, 링크로 담기까지 숨는 것(#409)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import CollectionPage from '@/app/collection/page';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { ROUTES } from '@/lib/routes';

// 담기 메뉴가 여러 장을 고르면 화면을 옮긴다 — jsdom 에는 Next 라우터가 없다
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// 가져올 곳 시트가 가이드로 옮긴다 — jsdom 에는 Next 라우터가 없다
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

function renderPage() {
  const client = makeQueryClient();
  // 현황 조회가 끝나지 않은 동안을 본다 — 끝나지 않는 조회를 먼저 걸어 두면 화면은 그 조회를 기다린다(흉내 없음, C-35)
  void client.prefetchQuery({
    queryKey: collectionQueries.summary().queryKey,
    queryFn: () => new Promise<never>(() => {}),
  });
  render(
    <QueryClientProvider client={client}>
      <CollectionAddMenuRequest>
        <CollectionPage />
      </CollectionAddMenuRequest>
    </QueryClientProvider>,
  );
}

describe('CollectionPage', () => {
  it('현황을 받는 동안 머리줄과, 값만 빈 틀을 보이고 현황 카드는 누를 수 있다', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Collection' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    expect(screen.getByRole('heading', { name: '카테고리' })).toBeVisible();
    expect(screen.getByRole('link', { name: '전체' })).toHaveAttribute(
      'href',
      ROUTES.collectionAll,
    );
  });

  it.each([
    { vercelEnv: 'production', unfinished: 0 },
    { vercelEnv: 'preview', unfinished: 2 },
    { vercelEnv: undefined, unfinished: 2 },
  ])(
    'VERCEL_ENV 가 $vercelEnv 면 다음 화면이 없는 담기 버튼 수는 $unfinished',
    ({ vercelEnv, unfinished }) => {
      vi.stubEnv('VERCEL_ENV', vercelEnv);
      renderPage();

      // 메뉴는 누르기 전에도 닫힌 채 그려져 있다
      expect(
        screen.queryAllByText(/^(앱에서 가져오기|이미지로 담기)$/),
      ).toHaveLength(unfinished);
      expect(screen.getByText('링크로 담기')).toBeInTheDocument();
    },
  );
});
