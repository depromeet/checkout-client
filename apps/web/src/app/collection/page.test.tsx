// 잡으려는 실패: 컬렉션 현황을 받는 동안 머리줄 아래가 로딩 없이 빈 화면인 것(#272),
// 덜 된 담기 메뉴가 12월 29일 운영 배포에 나가는 것(#448)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import CollectionPage from '@/app/collection/page';
import { collectionQueries } from '@/features/collection/collection-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';

function renderPage() {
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
}

describe('CollectionPage', () => {
  it('현황을 받는 동안 머리줄과 로딩을 보인다', () => {
    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    expect(screen.getByRole('link', { name: '마이페이지' })).toBeVisible();
  });

  it('덜 된 담기 메뉴를 두지 않는다(#448)', () => {
    renderPage();

    expect(
      screen.queryByRole('button', { name: '담기 메뉴 열기' }),
    ).not.toBeInTheDocument();
    // 메뉴는 닫혀 있어도 그려지므로 글자로도 본다
    expect(
      screen.queryByText(/^(앱에서 가져오기|이미지로 담기|링크로 담기)$/),
    ).not.toBeInTheDocument();
  });
});
