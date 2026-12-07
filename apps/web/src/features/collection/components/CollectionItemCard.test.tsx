import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { itemCardSchema } from '@/features/collection/api/collection-item.schema';
import { CollectionItemCard } from '@/features/collection/components/CollectionItemCard';

const { toggleBookmark } = vi.hoisted(() => ({ toggleBookmark: vi.fn() }));

vi.mock('@/features/collection/collection-queries', () => ({
  useToggleBookmark: (itemId: number) => ({
    mutate: (bookmarked: boolean) => toggleBookmark(itemId, bookmarked),
  }),
}));

const NOW = new Date(2026, 11, 7, 9);
const ITEM = itemCardSchema.parse({
  itemId: 7,
  cardType: 'C',
  title: null,
  platform: 'OTHER',
  platformName: 'Instagram',
  thumbnailUrl: null,
  savedAt: new Date(2026, 11, 6, 18).toISOString(),
  memo: '주말에 방문할 곳',
  confirmed: false,
  bookmarked: true,
});

describe('CollectionItemCard', () => {
  it('링크 저장물의 정보를 표시하고 북마크를 버튼으로 제공한다', async () => {
    render(<CollectionItemCard item={ITEM} now={NOW} />);

    expect(screen.getByText('Instagram')).toBeInTheDocument();
    expect(screen.getByText('주말에 방문할 곳')).toBeInTheDocument();
    expect(screen.getByText('미확인')).toBeInTheDocument();
    expect(screen.getByText('어제 저장')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    const button = screen.getByRole('button', {
      name: '북마크',
      pressed: true,
    });
    await userEvent.click(button);
    expect(toggleBookmark).toHaveBeenCalledExactlyOnceWith(ITEM.itemId, false);
  });

  it('확인한 카드는 미확인 표시를 숨긴다', () => {
    render(
      <CollectionItemCard
        item={itemCardSchema.parse({ ...ITEM, confirmed: true })}
        now={NOW}
      />,
    );
    expect(screen.queryByText('미확인')).not.toBeInTheDocument();
  });
});
