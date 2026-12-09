// 잡으려는 실패: 탭에 서버가 준 개수를 붙이지 않거나 다른 칸의 개수를 붙이는 것
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { getImportItemsSchema } from '@/features/import/api/get-import-items.schema';
import { getImportLimitsSchema } from '@/features/import/api/get-import-limits.schema';
import { ImportScreen } from '@/features/import/components/ImportScreen';
import { importQueries } from '@/features/import/import-queries';

const RESET_AT = '2026-12-13T00:00:00+09:00';

// 정리 실패 카드 하나 — 더 확인할 카드가 없어 5초 확인이 돌지 않는다
const page = getImportItemsSchema.parse({
  counts: { all: 7, unclassified: 5 },
  items: [
    {
      itemId: 1,
      originalUrl: 'https://brunch.co.kr/@example/123',
      title: '작은 습관을 만드는 방법',
      platform: 'OTHER',
      platformName: '브런치',
      chip: 'FAILED',
      failReason: 'ACCESS_DENIED',
      retryable: false,
      memoNeeded: false,
      reclassifying: false,
      requestedAt: '2026-12-12T03:00:00Z',
      savedAt: '2026-12-12T03:00:00Z',
    },
  ],
  nextCursor: null,
});

const limits = getImportLimitsSchema.parse({
  save: { used: 0, limit: 20, resetAt: RESET_AT },
  retry: { used: 0, limit: 5, resetAt: RESET_AT },
  reclassify: { used: 0, limit: 5, resetAt: RESET_AT },
});

function renderScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  queryClient.setQueryData(importQueries.items('ALL').queryKey, {
    pages: [page],
    pageParams: [null],
  });
  queryClient.setQueryData(importQueries.limits().queryKey, limits);
  render(
    <QueryClientProvider client={queryClient}>
      <ImportScreen />
    </QueryClientProvider>,
  );
}

describe('ImportScreen', () => {
  it('탭 이름 옆에 서버가 준 개수를 붙인다', () => {
    renderScreen();

    expect(screen.getByRole('tab', { name: '전체 7' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '미분류 5' })).toBeInTheDocument();
  });
});
