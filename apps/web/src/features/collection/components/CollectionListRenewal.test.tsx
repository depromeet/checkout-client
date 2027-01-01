// 잡으려는 실패: 정리 중 · 정리 멈춤 카드가 상세로 가는 것, 정리 중 카드를 눌러도 아무 반응이 없는 것,
// 정리 중 카드에 미확인 · 카테고리가 보이는 것, 카테고리가 없는 카드에서 멈추는 것,
// 미확인이 0개인데 "미확인만 보기"를 누를 수 있는 것, 고를 카테고리가 없는데 선택 버튼이 보이는 것,
// 카테고리를 골라도 시트가 닫히지 않거나 목록이 바뀌지 않는 것(#449)
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { CategoryPickerSheet } from '@/features/collection/components/CategoryPickerSheet';
import { CollectionListCard } from '@/features/collection/components/CollectionListCard';
import { CollectionListTitleBar } from '@/features/collection/components/CollectionListTitleBar';
import { ListFilterBar } from '@/features/collection/components/ListFilterBar';
import { listCardSchema } from '@/lib/api/get-items.schema';

vi.mock('@/features/collection/collection-queries', () => ({
  useToggleBookmark: () => ({ mutate: vi.fn() }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));

function renderCard(
  input: Partial<z.input<typeof listCardSchema>>,
  isConsentWithdrawn = false,
) {
  const onOrganizingPress = vi.fn();
  render(
    <CollectionListCard
      item={listCardSchema.parse({
        itemId: 7,
        cardType: 'B',
        title: 'UX 요약',
        thumbnailUrl: null,
        platform: 'OTHER',
        platformName: '브런치',
        originalUrl: 'https://example.com',
        savedAt: '2026-12-27T03:00:00Z',
        memo: '다시 보기',
        confirmed: false,
        bookmarked: false,
        itemType: 'LINK',
        category: { code: 'DESIGN', name: '디자인·아이디어' },
        processStatus: 'DONE',
        ...input,
      })}
      source="all"
      now={new Date('2026-12-28T12:00:00+09:00')}
      isConsentWithdrawn={isConsentWithdrawn}
      onOrganizingPress={onOrganizingPress}
    />,
  );
  return { onOrganizingPress };
}

describe('CollectionListCard', () => {
  it('정리가 끝난 카드는 상세로 가고 카테고리 · 저장 시점 · 메모 · 미확인을 보인다', () => {
    renderCard({});

    const link = screen.getByRole('link', { name: /UX 요약/ });
    expect(link).toHaveAttribute('href', '/collection/items/7?from=all');
    for (const text of ['디자인·아이디어', '1일 전 저장', '메모', '미확인']) {
      expect(link).toHaveTextContent(text);
    }
  });

  it('정리 중인 카드는 상세로 가지 않고, 누르면 알린다', async () => {
    const { onOrganizingPress } = renderCard({
      processStatus: 'PENDING',
      category: null,
    });

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText('미확인')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /정리 중/ }));
    expect(onOrganizingPress).toHaveBeenCalledOnce();
  });

  it('동의를 철회해 정리가 멈춘 카드는 누를 수 없다', () => {
    renderCard({ processStatus: 'PROCESSING', category: null }, true);

    expect(screen.getByText('정리 멈춤')).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    // 북마크만 남는다
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('정리가 끝났는데 카테고리가 없어도 상세로 간다', () => {
    renderCard({ category: null });

    expect(screen.getByRole('link', { name: /UX 요약/ })).toBeVisible();
  });
});

describe('ListFilterBar', () => {
  it('누르면 켜고, 켜져 있으면 끈다', async () => {
    const onChange = vi.fn();
    const props = { count: 5, onUnconfirmedOnlyChange: onChange };
    const { rerender } = render(
      <ListFilterBar
        {...props}
        isUnconfirmedOnly={false}
        unconfirmedCount={2}
      />,
    );
    await userEvent.click(screen.getByRole('button', { pressed: false }));
    rerender(
      <ListFilterBar {...props} isUnconfirmedOnly unconfirmedCount={2} />,
    );
    await userEvent.click(screen.getByRole('button', { pressed: true }));

    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('미확인이 0개면 누를 수 없다', () => {
    render(
      <ListFilterBar
        count={5}
        isUnconfirmedOnly={false}
        onUnconfirmedOnlyChange={vi.fn()}
        unconfirmedCount={0}
      />,
    );

    expect(
      screen.getByRole('button', { name: '미확인만 보기' }),
    ).toBeDisabled();
  });

  it('켜져 있으면 미확인이 0개여도 끌 수 있다', () => {
    render(
      <ListFilterBar
        count={0}
        isUnconfirmedOnly
        onUnconfirmedOnlyChange={vi.fn()}
        unconfirmedCount={0}
      />,
    );

    expect(screen.getByRole('button', { name: '미확인만 보기' })).toBeEnabled();
  });
});

describe('CollectionListTitleBar', () => {
  it('고를 카테고리가 없으면 제목만 보인다', () => {
    render(<CollectionListTitleBar title="북마크" onPickCategory={null} />);

    expect(screen.getByRole('heading', { name: '북마크' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /카테고리 선택/ }),
    ).not.toBeInTheDocument();
  });
});

describe('CategoryPickerSheet', () => {
  // jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.open = false;
    });
  });

  it.each([
    {
      name: '다른 카테고리면 바꾸고 닫는다',
      pick: '맛집·장소',
      changes: [['PLACE']],
    },
    { name: '전체로 돌아간다', pick: '전체', changes: [[null]] },
    {
      name: '이미 고른 것이면 닫기만 한다',
      pick: '디자인·아이디어',
      changes: [],
    },
  ])('$name', async ({ pick, changes }) => {
    const onOpenChange = vi.fn();
    const onValueChange = vi.fn();
    render(
      <CategoryPickerSheet
        open
        onOpenChange={onOpenChange}
        categories={[
          { code: 'PLACE', name: '맛집·장소', count: 3, thumbnailUrl: null },
          {
            code: 'DESIGN',
            name: '디자인·아이디어',
            count: 2,
            thumbnailUrl: null,
          },
        ]}
        value="DESIGN"
        onValueChange={onValueChange}
      />,
    );
    expect(
      screen.getByRole('button', { name: '디자인·아이디어', current: true }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: pick }));

    // 시트가 쥔 기록 칸을 걷은 뒤에 바꾼다 — 걷는 것은 비동기다
    await waitFor(() => expect(onValueChange.mock.calls).toEqual(changes));
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });
});
