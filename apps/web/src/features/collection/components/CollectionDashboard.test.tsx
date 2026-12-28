// 잡으려는 실패: 저장물이 있는데 0개라고 안내하거나 그 반대인 것, 모두 정리 중인데 담으라고 안내하는 것,
// 저장물을 모두 지운 뒤에도 앞서 받은 인사이트가 남는 것, 카테고리 카드가 다른 카테고리 목록으로 가는 것,
// 썸네일을 불러오지 못한 자리가 깨진 그림으로 남는 것(#446)
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { getItemInsightSchema } from '@/features/collection/api/get-item-insight.schema';
import { CategoryShelf } from '@/features/collection/components/CategoryShelf';
import { InsightHeadline } from '@/features/collection/components/InsightHeadline';
import { summaryCategorySchema } from '@/lib/api/get-item-summary.schema';

const THUMBNAIL = 'https://example.com/thumbnail.png';

const { insight } = getItemInsightSchema.parse({
  insight: {
    category: { code: 'PLACE', name: '맛집·장소' },
    count: 1200,
    thumbnailUrls: [THUMBNAIL],
  },
});
const place = summaryCategorySchema.parse({
  code: 'PLACE',
  name: '맛집·장소',
  count: 1200,
  thumbnailUrl: THUMBNAIL,
});

describe('InsightHeadline', () => {
  it('가장 많이 담은 카테고리와 개수를 보인다', () => {
    render(<InsightHeadline insight={insight} totalCount={1200} />);

    expect(screen.getByRole('region', { name: '인사이트' })).toHaveTextContent(
      '최근 30일 동안맛집·장소 정보를 1,200개 담았어요',
    );
  });

  it.each([
    { name: '저장물이 0개', insight, totalCount: 0, text: /아직 담은 정보가/ },
    {
      name: '보여 줄 인사이트가 없음',
      insight: null,
      totalCount: 2,
      text: /정보가 더 모이면/,
    },
  ])('$name — 안내로 바뀐다', ({ insight: shown, totalCount, text }) => {
    render(<InsightHeadline insight={shown} totalCount={totalCount} />);

    expect(screen.getByText(text)).toBeVisible();
    expect(screen.queryByText('최근 30일 동안')).not.toBeInTheDocument();
  });
});

describe('CategoryShelf', () => {
  it('카드를 누르면 그 카테고리의 목록으로 간다', () => {
    render(<CategoryShelf categories={[place]} totalCount={1200} />);

    expect(
      screen.getByRole('link', { name: '1,200 맛집·장소' }),
    ).toHaveAttribute('href', '/collection/all?category=PLACE');
  });

  it('썸네일을 불러오지 못하면 대체 이미지로 바꾼다', () => {
    const { container } = render(
      <CategoryShelf categories={[place]} totalCount={1200} />,
    );
    // 카드 위 그림과 앞판 뒤로 비치는 그림
    const broken = () => container.querySelectorAll(`img[src="${THUMBNAIL}"]`);
    expect(broken()).toHaveLength(2);

    broken().forEach((image) => fireEvent.error(image));

    expect(broken()).toHaveLength(0);
    expect(container.querySelectorAll('img')).toHaveLength(2);
  });

  it.each([
    { totalCount: 0, text: '+를 눌러 정보를 담아 보세요.' },
    { totalCount: 3, text: '정보를 정리하고 있어요.' },
  ])(
    '보일 카테고리가 없고 전체가 $totalCount 개면 "$text"',
    ({ totalCount, text }) => {
      render(
        <CategoryShelf
          categories={[{ ...place, count: 0 }]}
          totalCount={totalCount}
        />,
      );

      expect(screen.getByText(text)).toBeVisible();
    },
  );
});
