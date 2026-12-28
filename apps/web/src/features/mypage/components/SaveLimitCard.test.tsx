// 잡으려는 실패: 쓴 개수를 남은 개수로 보이는 것, 링크와 이미지를 바꿔 보이는 것, 한도를 넘겨 써 음수가 보이는 것,
// 서버가 아직 따로 센 한도를 주지 않을 때(필드 없음 · null) 화면이 깨지거나 빈 카드가 보이는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SaveLimitCard } from '@/features/mypage/components/SaveLimitCard';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { itemQueries } from '@/lib/query/item-queries';

// 지난 시각이면 바로 다시 받으므로 앞으로의 시각을 준다
const resetAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
const daily = { used: 0, limit: 5, resetAt };
const weekly = (used: number, limit: number) => ({
  used,
  limit,
  resetAt,
});

function renderCard(limits: object) {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    itemQueries.limits().queryKey,
    // 기획 레포 be/api-import.md I-4 응답 예시(checkout-spec#86)
    getImportLimitsSchema.parse({
      save: weekly(120, 500),
      retry: daily,
      reclassify: daily,
      ...limits,
    }),
  );
  return render(
    <QueryClientProvider client={queryClient}>
      <SaveLimitCard />
    </QueryClientProvider>,
  );
}

const rowTexts = () =>
  screen.getAllByRole('listitem').map((row) => row.textContent);

describe('SaveLimitCard', () => {
  it('링크와 이미지마다 남은 개수를 보인다', () => {
    renderCard({
      saveByType: { link: weekly(120, 500), image: weekly(3, 50) },
    });

    expect(
      screen.getByRole('region', { name: '이번 주 저장 한도' }),
    ).toBeInTheDocument();
    expect(rowTexts()).toEqual(['링크380개 남음', '이미지47개 남음']);
  });

  it('다 쓰거나 넘겨 쓰면 0개 남음', () => {
    renderCard({
      saveByType: { link: weekly(500, 500), image: weekly(51, 50) },
    });

    expect(rowTexts()).toEqual(['링크0개 남음', '이미지0개 남음']);
  });

  it.each([
    ['필드가 없으면', {}],
    ['null 이면', { saveByType: null }],
  ])('서버 응답에 %s 카드를 그리지 않는다', (_, limits) => {
    const { container } = renderCard(limits);

    expect(container).toBeEmptyDOMElement();
  });
});
