// 잡으려는 실패: 썸네일이 없거나 불러오지 못했는데 이미지 자리가 남는 것, 요약이 없는데 요약 칸이 보이는 것,
// 메모를 쓰는 동안 [보러가기]가 메모 칸을 덮는 것, 이미지 저장물에 [보러가기]가 보이는 것(#454)
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { CollectionItemDetailContent } from '@/features/collection/components/CollectionItemDetailContent';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

const THUMBNAIL = 'https://example.com/thumbnail.png';

function renderContent(patch: Partial<z.input<typeof getItemSchema>> = {}) {
  const item = getItemSchema.parse({
    itemId: 7,
    title: '주말 브런치 맛집 정리',
    thumbnailUrl: null,
    platform: 'BLOG',
    platformName: '블로그',
    savedAt: '2026-12-12T03:00:00Z',
    originalUrl: 'https://example.com/post',
    confirmed: true,
    bookmarked: false,
    memo: null,
    category: { code: 'ETC', name: '기타' },
    processStatus: 'DONE',
    failReason: null,
    retry: 'HIDDEN',
    linkOnly: false,
    reclassify: 'HIDDEN',
    reclassifyResult: null,
    ...patch,
  } satisfies z.input<typeof getItemSchema>);
  return render(
    <QueryClientProvider client={makeQueryClient()}>
      <CollectionItemDetailContent
        item={item}
        onOpenOriginal={vi.fn()}
        consentWithdrawn={false}
        onConsentRequired={vi.fn()}
        onNotify={vi.fn()}
        onLeave={vi.fn()}
      />
    </QueryClientProvider>,
  );
}

describe('CollectionItemDetailContent', () => {
  it('썸네일이 없으면 이미지 자리를 두지 않고, 불러오지 못해도 없앤다', () => {
    const { container, unmount } = renderContent();
    expect(container.querySelector('img')).not.toBeInTheDocument();
    unmount();

    const loaded = renderContent({ thumbnailUrl: THUMBNAIL }).container;
    const images = [...loaded.querySelectorAll('img')];
    expect(images).toHaveLength(2);
    images.forEach((image) => fireEvent.error(image));
    expect(loaded.querySelector('img')).not.toBeInTheDocument();
  });

  it('요약은 있을 때만 보인다', () => {
    renderContent().unmount();
    expect(screen.queryByText('요약')).not.toBeInTheDocument();

    renderContent({ summary: '성수동 카페 세 곳' });
    expect(screen.getByRole('heading', { name: '요약' })).toBeVisible();
    expect(screen.getByText('성수동 카페 세 곳')).toBeVisible();
  });

  it('메모를 쓰는 동안 [보러가기]를 숨긴다', async () => {
    renderContent();
    expect(screen.getByRole('link', { name: '보러가기' })).toBeVisible();

    await userEvent.type(screen.getByRole('textbox', { name: '메모' }), '카페');
    expect(
      screen.queryByRole('link', { name: '보러가기' }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '취소' }));
    expect(screen.getByRole('link', { name: '보러가기' })).toBeVisible();
  });

  it('이미지 저장물은 [크게 보기]다', () => {
    renderContent({ itemType: 'IMAGE' });

    expect(screen.getByRole('button', { name: '크게 보기' })).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
