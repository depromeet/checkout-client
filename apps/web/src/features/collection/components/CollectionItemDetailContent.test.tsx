// 잡으려는 실패: 정리 전 · 정리 중 상세가 시안(4056:22757 · 4056:22833)과 다르게 그려지는 것(#269) —
// 상태 칩 대신 미확인 배지, 안내 한 줄 대신 상태 이름, 메모 아래 꺼진 [다시 분류하기]가 남는 것, 미디어 자리가 보이는 것,
// 메모 + 가 사라지거나 눌리는 것. 정리 완료 상세의 미확인 · 미디어 · 재분류 칸이 함께 사라지는 것.
// 한도는 캐시에 심고 메모 · 카테고리 · 재분류 뮤테이션 훅만 흉내 낸다 (C-35)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { CollectionItemDetailContent } from '@/features/collection/components/CollectionItemDetailContent';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { itemQueries } from '@/lib/query/item-queries';

vi.mock('@/features/collection/collection-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useChooseItemCategory: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateItemMemo: () => ({ mutate: vi.fn(), isPending: false }),
  useReclassifyItem: () => ({ mutate: vi.fn(), isPending: false }),
}));

const RESET_AT = '2026-12-12T15:00:00Z';
const MEDIA = '미디어 자리';

function renderContent(patch: Partial<z.input<typeof getItemSchema>>) {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    itemQueries.limits().queryKey,
    getImportLimitsSchema.parse({
      save: { used: 0, limit: 20, resetAt: RESET_AT },
      retry: { used: 0, limit: 5, resetAt: RESET_AT },
      reclassify: { used: 1, limit: 5, resetAt: RESET_AT },
    }),
  );
  const item = getItemSchema.parse({
    itemId: 7,
    title: null,
    thumbnailUrl: null,
    platform: 'OTHER',
    platformName: '위키백과',
    savedAt: '2026-12-12T03:00:00Z',
    originalUrl: 'https://ko.wikipedia.org/wiki/서울',
    confirmed: false,
    bookmarked: false,
    memo: null,
    category: null,
    processStatus: 'PENDING',
    failReason: null,
    retry: 'HIDDEN',
    linkOnly: false,
    reclassify: 'NOT_READY',
    reclassifyResult: null,
    ...patch,
  } satisfies z.input<typeof getItemSchema>);
  render(
    <QueryClientProvider client={queryClient}>
      <CollectionItemDetailContent
        item={item}
        media={<p>{MEDIA}</p>}
        embedFailed={false}
        openingOriginal={false}
        onOpenOriginal={vi.fn()}
        consentWithdrawn={false}
        onConsentRequired={vi.fn()}
        onNotify={vi.fn()}
      />
    </QueryClientProvider>,
  );
}

describe('CollectionItemDetailContent', () => {
  it.each([
    { processStatus: 'PENDING', chip: '정리 전' },
    { processStatus: 'PROCESSING', chip: '정리 중' },
  ] as const)(
    '$processStatus 면 미디어 없이 $chip 칩과 안내 한 줄을 보이고 메모 아래 재분류 칸이 없다',
    ({ processStatus, chip }) => {
      renderContent({ processStatus });

      expect(screen.getByText(chip)).toBeInTheDocument();
      expect(screen.queryByText('미확인')).not.toBeInTheDocument();
      expect(screen.queryByText(MEDIA)).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(
        '정리가 완료된 후 다시 분류할 수 있어요.',
      );
      expect(
        screen.queryByRole('button', { name: /다시 분류하기/ }),
      ).not.toBeInTheDocument();
    },
  );

  it('정리 중에는 메모 + 와 칸을 꺼진 채 보인다', () => {
    renderContent({ processStatus: 'PROCESSING' });

    expect(screen.getByRole('button', { name: '메모 쓰기' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: '메모' })).toBeDisabled();
  });

  it('정리가 끝난 미확인 상세는 미디어 · 미확인 배지 · 재분류 칸을 그대로 보인다', () => {
    renderContent({ processStatus: 'DONE', reclassify: 'AVAILABLE' });

    expect(screen.getByText('미확인')).toBeInTheDocument();
    expect(screen.getByText(MEDIA)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /다시 분류하기/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: '메모 쓰기' })).toBeEnabled();
  });
});
