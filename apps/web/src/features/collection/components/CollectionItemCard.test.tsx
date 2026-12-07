import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { ItemCard } from '@/features/collection/api/collection-item.schema';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';
import { CollectionItemCard } from '@/features/collection/components/CollectionItemCard';

const NOW = new Date(2026, 11, 7, 9);
const ITEM: ItemCard = {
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
};

describe('CollectionItemCard', () => {
  it('링크 저장물의 정보를 표시하고 북마크를 버튼으로 제공한다', async () => {
    const onToggle = vi.fn();
    render(
      <CollectionItemCard
        item={ITEM}
        now={NOW}
        bookmarkAction={
          <CollectionBookmarkButton bookmarked onToggle={onToggle} />
        }
      />,
    );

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
    expect(onToggle).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('확인한 카드는 미확인 표시를 숨긴다', () => {
    render(
      <CollectionItemCard
        item={{ ...ITEM, confirmed: true }}
        now={NOW}
        bookmarkAction={null}
      />,
    );
    expect(screen.queryByText('미확인')).not.toBeInTheDocument();
  });
});
