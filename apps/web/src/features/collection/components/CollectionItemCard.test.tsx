// 잡으려는 실패: 유형 C의 메모 · 플랫폼 누락, 상세 링크 주소, 북마크 버튼 동작, 썸네일 실패 뒤 대체 이미지 누락.
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { itemCardSchema } from '@/features/collection/api/collection-item.schema';
import { CollectionItemCard } from '@/features/collection/components/CollectionItemCard';
import { collectionItemRoute } from '@/lib/routes';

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
  it('링크 저장물의 정보만 상세 링크에 표시하고 북마크는 독립 버튼으로 제공한다', async () => {
    render(<CollectionItemCard item={ITEM} source="all" now={NOW} />);

    const link = screen.getByRole('link', {
      name: /주말에 방문할 곳.*Instagram/,
    });
    expect(link).toHaveAttribute(
      'href',
      collectionItemRoute(ITEM.itemId, 'all'),
    );
    expect(within(link).getByText('미확인')).toBeInTheDocument();
    expect(within(link).getByText('1일 전 저장')).toBeInTheDocument();
    expect(within(link).queryByRole('button')).not.toBeInTheDocument();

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
        source="unconfirmed"
        now={NOW}
      />,
    );
    expect(screen.queryByText('미확인')).not.toBeInTheDocument();
  });

  it('썸네일 실패는 이미지 자리 표시로 바꾸고 새 이미지 주소는 다시 불러온다', () => {
    const item = itemCardSchema.parse({
      ...ITEM,
      cardType: 'A',
      title: '저장한 정보',
    });
    const { rerender } = render(
      <CollectionItemCard item={item} source="all" now={NOW} />,
    );
    const withImage = itemCardSchema.parse({
      ...item,
      thumbnailUrl: 'https://example.com/first.jpg',
    });
    rerender(<CollectionItemCard item={withImage} source="all" now={NOW} />);
    fireEvent.error(screen.getByRole('presentation', { hidden: true }));
    expect(screen.queryByRole('presentation', { hidden: true })).toBeNull();

    rerender(
      <CollectionItemCard
        item={itemCardSchema.parse({
          ...withImage,
          thumbnailUrl: 'https://example.com/second.jpg',
        })}
        source="all"
        now={NOW}
      />,
    );
    expect(screen.getByRole('presentation', { hidden: true })).toHaveAttribute(
      'src',
      'https://example.com/second.jpg',
    );
  });

  it.each([null, '  '])(
    '메모가 %j인 C는 플랫폼으로 본문 문구를 표시한다',
    (memo) => {
      render(
        <CollectionItemCard
          item={itemCardSchema.parse({ ...ITEM, memo })}
          source="all"
          now={NOW}
        />,
      );
      expect(screen.getByText('Instagram에서 담은 링크')).toBeInTheDocument();
      expect(screen.queryByText('Instagram')).not.toBeInTheDocument();
    },
  );

  it('메모와 플랫폼명이 없는 C도 저장 시점과 북마크를 제공한다', () => {
    render(
      <CollectionItemCard
        item={itemCardSchema.parse({ ...ITEM, memo: null, platformName: null })}
        source="all"
        now={NOW}
      />,
    );
    expect(screen.queryByText(/에서 담은 링크/)).not.toBeInTheDocument();
    expect(screen.getByText('1일 전 저장')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '북마크' })).toBeInTheDocument();
  });
});
